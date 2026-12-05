import json
from pathlib import Path
import shutil
import sqlite3
import tempfile
import unittest
import release_guard as guard
import sqlite_snapshot as backup

RELEASE=Path(__file__).resolve().parents[2]

class Operations(unittest.TestCase):
    def setUp(self):
        self.scratch=tempfile.TemporaryDirectory()
        self.addCleanup(self.scratch.cleanup)
        self.root=Path(self.scratch.name)

    def package(self):
        root=self.root/"package"
        for c in guard.COMPONENTS:
            shutil.copytree(RELEASE/c,root/c)
        f=root/guard.MANIFEST
        f.parent.mkdir(parents=True)
        shutil.copy2(RELEASE/guard.MANIFEST,f)
        return root

    def database(self,wal=False):
        path=self.root/"source.sqlite"
        conn=sqlite3.connect(path)
        self.addCleanup(conn.close)
        if wal:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA wal_autocheckpoint=0")
        for table in backup.REQUIRED|{"lb_assets"}:
            conn.execute(f"CREATE TABLE {table}(id integer primary key, content text)")
            conn.execute(f"INSERT INTO {table} VALUES(1,'synthetic fixture')")
        conn.commit()
        return path,conn

    def test_package(self):
        r,_=guard.verify_package(RELEASE)
        self.assertTrue(r["package_matches_manifest"])
        self.assertEqual(r["files"],117)

    def test_missing_file(self):
        root=self.package()
        (root/"REALTIME/hub.mjs").unlink()
        self.assertEqual(guard.verify_package(root)[0]["missing"],["REALTIME/hub.mjs"])

    def test_modified_file(self):
        root=self.package()
        (root/"REALTIME/hub.mjs").write_text("changed")
        self.assertEqual(guard.verify_package(root)[0]["changed"],["REALTIME/hub.mjs"])

    def test_unexpected_file(self):
        root=self.package()
        (root/"FRONTEND/src/duplicate.ts").write_text("extra")
        self.assertEqual(guard.verify_package(root)[0]["unexpected"],["FRONTEND/src/duplicate.ts"])

    def test_unsafe_manifest(self):
        root=self.package()
        mp=root/guard.MANIFEST
        data=json.loads(mp.read_text())
        data["files"]["FRONTEND/../.env"]={"sha256":"0"*64,"bytes":0}
        mp.write_text(json.dumps(data))
        with self.assertRaises(ValueError):guard.verify_package(root)

    def test_case_collision(self):
        root=self.package()
        mp=root/guard.MANIFEST
        data=json.loads(mp.read_text())
        data["files"]["REALTIME/HUB.MJS"]=data["files"]["REALTIME/hub.mjs"]
        mp.write_text(json.dumps(data))
        with self.assertRaises(ValueError):guard.verify_package(root)

    def test_symlink(self):
        root=self.package()
        file=root/"REALTIME/hub.mjs"
        target=self.root/"outside.mjs";target.write_text("secret fixture")
        file.unlink();file.symlink_to(target)
        with self.assertRaises(ValueError):guard.verify_package(root)

    def test_preflight_read_only(self):
        roots={c:self.root/c for c in guard.COMPONENTS}
        for c,folder in roots.items():shutil.copytree(RELEASE/c,folder)
        file=roots["REALTIME"]/"hub.mjs";file.write_text("local variation")
        original=file.read_bytes()
        r=guard.preflight(RELEASE,roots)
        self.assertIn("hub.mjs",r["components"]["REALTIME"]["changed_review_required"])
        self.assertIn("artisan",r["components"]["BACKEND"]["missing_installation_markers"])
        self.assertEqual(file.read_bytes(),original)
        self.assertEqual(r["result"],"REVIEW_REQUIRED")

    def test_preflight_overlapping(self):
        for d in ("one","two"):(self.root/d).mkdir()
        with self.assertRaises(ValueError):guard.preflight(RELEASE,{"FRONTEND":self.root/"one","BACKEND":self.root/"one","REALTIME":self.root/"two"})

    def test_backup_and_verify(self):
        src,conn=self.database()
        before=backup.sha(src)
        dest=self.root/"snapshot"
        r=backup.create(src,dest)
        self.assertEqual(r["result"],"VERIFIED_SQLITE_SNAPSHOT")
        self.assertTrue(r["asset_table_present"])
        self.assertEqual(r["migration_count"],1)
        self.assertEqual(backup.verify(dest)["sha256"],r["sha256"])
        self.assertEqual(backup.sha(src),before)

    def test_wal_committed_and_uncommitted(self):
        src,conn=self.database(wal=True)
        self.assertTrue(Path(str(src)+"-wal").exists())
        conn.execute("UPDATE lb_pages SET content='committed'")
        conn.commit()
        conn.execute("UPDATE lb_pages SET content='uncommitted'")
        dest=self.root/"wal-snapshot"
        backup.create(src,dest)
        copy=sqlite3.connect(dest/backup.DB_NAME)
        try:self.assertEqual(copy.execute("SELECT content FROM lb_pages").fetchone()[0],"committed")
        finally:copy.close()
        self.assertEqual(conn.execute("SELECT content FROM lb_pages").fetchone()[0],"uncommitted")
        conn.rollback()

    def test_backup_no_overwrite(self):
        src,_=self.database()
        dest=self.root/"existing";dest.mkdir()
        sentinel=dest/"untouched";sentinel.write_text("do not touch")
        with self.assertRaises(ValueError):backup.create(src,dest)
        self.assertEqual(sentinel.read_text(),"do not touch")

    def test_hash_mismatch(self):
        src,_=self.database()
        dest=self.root/"snapshot";backup.create(src,dest)
        with (dest/backup.DB_NAME).open("ab") as f:f.write(b"damaged")
        with self.assertRaises(ValueError):backup.verify(dest)

    def test_bad_metadata(self):
        src,_=self.database()
        dest=self.root/"snapshot";backup.create(src,dest)
        m=dest/backup.META_NAME
        data=json.loads(m.read_text());data["migration_count"]=99;m.write_text(json.dumps(data))
        with self.assertRaises(ValueError):backup.verify(dest)

    def test_incomplete(self):
        dest=self.root/"incomplete";dest.mkdir()
        with self.assertRaises(ValueError):backup.verify(dest)

    def test_unrelated_db(self):
        src=self.root/"unrelated.sqlite"
        conn=sqlite3.connect(src);conn.execute("CREATE TABLE example(id)");conn.close()
        dest=self.root/"snapshot"
        with self.assertRaises(ValueError):backup.create(src,dest)
        self.assertFalse(dest.exists())

    def test_fk_violation_rejected(self):
        src,conn=self.database()
        conn.execute("CREATE TABLE test_relation(id integer REFERENCES lb_pages(id))")
        conn.execute("INSERT INTO test_relation VALUES(99)");conn.commit()
        dest=self.root/"snapshot"
        with self.assertRaises(ValueError):backup.create(src,dest)
        self.assertFalse((dest/backup.META_NAME).exists())

    def test_tampered_aux_file(self):
        src,_=self.database()
        dest=self.root/"snapshot";backup.create(src,dest)
        (dest/(backup.DB_NAME+"-wal")).touch()
        with self.assertRaises(ValueError):backup.verify(dest)

    def test_backup_link(self):
        src,_=self.database()
        link=self.root/"db-link";link.symlink_to(src)
        with self.assertRaises(ValueError):backup.create(link,self.root/"new")

    def test_disposable_restore_drill(self):
        src,conn=self.database(wal=True)
        conn.execute("UPDATE lb_pages SET content='fictional saved lesson'")
        conn.execute("UPDATE lb_revisions SET content='fictional previous revision'")
        conn.execute("UPDATE lb_assets SET content='fictional image payload'")
        conn.commit()
        dest=self.root/"snapshot";backup.create(src,dest)
        restored=self.root/"disposable-restored.sqlite"
        shutil.copyfile(dest/backup.DB_NAME,restored)
        self.assertEqual(backup.sha(restored),backup.verify(dest)["sha256"])
        with sqlite3.connect(restored) as copy:
            for table,expected in (("lb_pages","fictional saved lesson"),("lb_revisions","fictional previous revision"),("lb_assets","fictional image payload")):
                self.assertEqual(copy.execute(f"SELECT content FROM {table}").fetchone()[0],expected)
            copy.execute("DELETE FROM lb_pages")
        self.assertEqual(conn.execute("SELECT content FROM lb_pages").fetchone()[0],"fictional saved lesson")
        self.assertEqual(backup.verify(dest)["result"],"VERIFIED_SQLITE_SNAPSHOT")

    def test_corrupt_source(self):
        src=self.root/"source.sqlite";src.write_bytes(b"not a SQLite database")
        with self.assertRaises(sqlite3.DatabaseError):backup.create(src,self.root/"snapshot")
        self.assertFalse((self.root/"snapshot").exists())

    def test_nonexistent_source_not_created(self):
        src=self.root/"missing.sqlite"
        with self.assertRaises(FileNotFoundError):backup.create(src,self.root/"snapshot")
        self.assertFalse(src.exists())

if __name__=="__main__":
    unittest.main(verbosity=2)
