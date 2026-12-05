from pathlib import Path
import unittest
root=Path(__file__).resolve().parents[1]
def read(p):return (root/p).read_text()
c=read('BACKEND/app/Http/Controllers/LiveBoardController.php');g=read('BACKEND/app/Http/Controllers/LiveBoardGuestController.php')
f=read('FRONTEND/src/OnlineApp.tsx');d=read('FRONTEND/src/RevisionHistoryDialog.ts');r=read('BACKEND/routes/liveboard-dashboard.php')
class Checks(unittest.TestCase):
 def test_staff_routes(self):
  self.assertIn("'auth','throttle:60,1'",r)
  for x in ('revisionHistory','revisionPreview','restoreRevision'):self.assertIn(x,r)
  for x in ('$this->historyActor($r)','$this->page($u,$page)'):self.assertGreaterEqual(c.count(x),2)
 def test_append_restore(self):
  s=c.split('public function restoreRevision(')[1].split('public function ticket(')[0]
  for x in ('DB::transaction', '$this->page($u,$page,true)', '$this->historyActor($r,true)', 'lockForUpdate()', 'History::restorable', '$target<$expected', '$rev=$expected+1', "'restored_from'=>$target","'page.restore_revision'",'hash_equals','Assets::store','Assets::read'):self.assertIn(x,s)
 def test_stale_save_barrier(self):
  for src in [c,g]:
   s=src.split('public function save(')[1]
   self.assertLess(s.index("whereNotNull('restored_from')"),s.index('Scene::merge'))
 def test_client_safety(self):
  for x in ('historyClean()','s.rev!==request.expected','validatePageReply(data,scope,request.expected+1)','revisionFingerprint(data.scene)','install(data)','hint()'):self.assertIn(x,f)
  for x in ('validateRevisionPreview','restoreAllowed','confirmed','restoreBusy','URL.revokeObjectURL','showModal()'):self.assertIn(x,d)
 def test_migration_no_rewrite(self):
  m=read('BACKEND/database/migrations/2026_12_04_000336_add_liveboard_revision_origin.php')
  self.assertIn("unsignedInteger('restored_from')->nullable()",m);self.assertIn("whereNotNull('restored_from')",m);self.assertNotIn('->update(',m)
if __name__=='__main__':unittest.main(verbosity=2)
