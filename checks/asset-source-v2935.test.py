"""Structural source checks only; not PHP execution or database/authorization proof."""
import pathlib, unittest, re, hashlib
root=pathlib.Path(__file__).resolve().parent.parent
def read(s): return (root/s).read_text()
base='BACKEND/app/Http/Controllers/'
registered=read(base+'LiveBoardController.php');guest=read(base+'LiveBoardGuestController.php');project=read(base+'LiveBoardProjectController.php');template=read(base+'LiveBoardTemplateController.php')
codec=read('BACKEND/app/Support/LiveBoardAssetCodec.php');service=read('BACKEND/app/Support/LiveBoardAssets.php');app=read('FRONTEND/src/OnlineApp.tsx')
def method(src,name):return src.split('function '+name+'(')[1].split(' function ')[0]
class Wiring(unittest.TestCase):
 def test_scoped_load(self):
  self.assertIn("where('lesson_id',$scope)->whereIn('hash',$hashes)",service)
  self.assertIn("where('lesson_id',$scope)->whereIn('hash',array_keys($assets))",service)
  self.assertIn("($env->lesson??null)!==$lesson",codec)
  self.assertIn("hash_equals($hash,hash('sha256',$data))",codec)
 def test_authorized_read(self):
  self.assertLess(method(registered,'getPage').index('$this->page($u,$page)'),method(registered,'getPage').index('Assets::currentPage'))
  self.assertLess(method(guest,'page').index('$this->grant($r)'),method(guest,'page').index('Assets::currentPage'))
  self.assertIn("['id'=>$page,'lesson_id'=>$l->id]",method(guest,'page'))
  self.assertIn("['page_id'=>$page->id,'revision'=>(int)$since]",service)
 def test_save(self):
  for src in [registered,guest]:
   save=method(src,'save')
   self.assertIn('DB::transaction',save);self.assertIn('Assets::read((int)$l->id,$base)',save);self.assertIn('Assets::read((int)$l->id,$p->scene)',save)
   self.assertIn('Scene::merge($base,$current,$next)',save)
   self.assertIn('Assets::store((int)$l->id,$merged)',save)
   self.assertIn("'scene'=>$stored,'scene_bytes'=>strlen($merged)",save)
   self.assertIn("'revision'=>$rev,'scene'=>$stored",save)
   self.assertIn("'revision'=>$rev,'scene'=>$merged",save)
   self.assertIn('strict_base',save)
  self.assertIn('Policy::validateChange($role,$current,$merged)',method(guest,'save'))
 def test_copy(self):
  self.assertIn('Assets::read($lesson',method(registered,'duplicateLesson'))
  self.assertIn('Assets::read($lesson',method(registered,'continuousCopy'))
  self.assertIn('Assets::read((int)$b->id,$raw)',method(project,'commit'))
  self.assertIn('SUM(COALESCE(scene_bytes,LENGTH(scene)))',project)
  for src in [registered,project]:self.assertIn('Assets::store($lesson,$scene)',method(src,'insertPage'))
  self.assertIn('Assets::store($id,$scene)',template)
 def test_preview_conditional_metadata(self):
  self.assertLess(method(registered,'preview').index('$this->lesson($u,$lesson)'),method(registered,'preview').index('Assets::read'))
  self.assertIn("first(['id','lesson_id','revision'])",method(registered,'page'))
  self.assertIn("first(['id','lesson_id','revision'])",method(guest,'page'))
  self.assertLess(service.index('return $meta;'),service.index("first(['id','lesson_id','revision','scene'])"))
 def test_opt_in_no_uploads(self):
  self.assertIn("config('liveboard_assets.compact_writes',false)",service)
  self.assertIn("config('liveboard_assets.delta_reads',false)",service)
  self.assertIn("$r->query('asset_delta')==='1'",registered);self.assertIn("$r->query('asset_delta')==='1'",guest)
  self.assertNotIn('asset_delta',method(registered,'save'));self.assertNotIn('asset_delta',method(guest,'save'))
  self.assertIn('asset_delta=1',app);self.assertIn('hydrateAssetDelta(data,readPage,readRev,readBase)',app)
 def test_no_new_public_endpoint(self):
  baseline=(root/'CHECKS/source-sha256-v2934.txt').read_text().splitlines()
  for line in baseline:
   h,p=line.split('  ',1)
   if '/routes/' in p or p.startswith('REALTIME/'):self.assertEqual(hashlib.sha256((root/p).read_bytes()).hexdigest(),h,p)
 def test_native_and_rollback(self):
  self.assertIn('if (!self::packed($raw)) return $raw;',codec)
  self.assertIn('Scene::encode($scene)!==$raw',codec)
  self.assertIn('asset_scene_hash',codec)
  migration=read('BACKEND/database/migrations/2026_12_04_000335_create_liveboard_assets.php')
  self.assertIn("primary(['lesson_id','hash'])",migration)
  self.assertIn("DB::table('lb_assets')->exists()",migration)
  self.assertIn("DB::table('lb_revisions')->where('scene','like'",migration)
if __name__=='__main__':unittest.main(verbosity=2)
