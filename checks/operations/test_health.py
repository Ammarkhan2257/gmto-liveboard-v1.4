import http.server
import threading
import sqlite3
import tempfile
import unittest
from pathlib import Path
from local_health import http_probe,sqlite_probe
from sqlite_snapshot import REQUIRED,sha

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path=="/up":
            self.send_response(200);self.end_headers();self.wfile.write(b"fictional private html")
        elif self.path=="/health":
            self.send_response(200);self.end_headers();self.wfile.write(b'{"ok":true}')
        else:self.send_response(404);self.end_headers()
    def log_message(self,*args):pass

class Health(unittest.TestCase):
    def server(self,handler=Handler):
        s=http.server.ThreadingHTTPServer(("127.0.0.1",0),handler)
        t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
        self.addCleanup(s.server_close);self.addCleanup(s.shutdown)
        return s.server_port
    def test_live_and_private(self):
        port=self.server()
        a=http_probe(port,"backend");b=http_probe(port,"realtime")
        self.assertTrue(a["ok"]);self.assertTrue(b["ok"])
        self.assertNotIn("fictional",str(a))
    def test_redirect_not_followed(self):
        class Redirect(Handler):
            def do_GET(self):
                self.send_response(302);self.send_header("Location","http://invalid.example/private");self.end_headers()
        r=http_probe(self.server(Redirect),"backend")
        self.assertFalse(r["ok"]);self.assertEqual(r["status"],302)
    def test_realtime_invalid_response(self):
        class Bad(Handler):
            def do_GET(self):
                self.send_response(200);self.end_headers();self.wfile.write(b'{"ok":true,"secret":"fictional"}')
        r=http_probe(self.server(Bad),"realtime")
        self.assertFalse(r["ok"]);self.assertNotIn("fictional",str(r))
    def test_invalid_port(self):
        with self.assertRaises(ValueError):http_probe(0,"backend")
    def test_sqlite_metadata(self):
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/"fixture.sqlite"
            conn=sqlite3.connect(db)
            for name in REQUIRED|{"lb_assets"}:
                conn.execute(f"CREATE TABLE {name}(id INTEGER)")
            conn.commit();conn.close()
            h=sha(db)
            r=sqlite_probe(db);self.assertTrue(r["ok"]);self.assertTrue(r["asset_table_present"])
            self.assertEqual(sha(db),h)
    def test_missing_db_not_created(self):
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/"nonexistent.sqlite"
            self.assertFalse(sqlite_probe(db)["ok"]);self.assertFalse(db.exists())
    def test_unrelated_db(self):
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/"fixture.sqlite";conn=sqlite3.connect(db);conn.execute("CREATE TABLE unrelated(id INTEGER)");conn.close()
            self.assertFalse(sqlite_probe(db)["ok"])
if __name__=="__main__":unittest.main(verbosity=2)
