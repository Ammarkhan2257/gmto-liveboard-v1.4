"""Source wiring checks, not PHP runtime, integration or authorization tests."""
from pathlib import Path
import hashlib,unittest
root=Path(__file__).resolve().parents[1]
def read(path):return (root/path).read_text()
g=read('BACKEND/app/Http/Controllers/LiveBoardGuestController.php')
o=read('BACKEND/app/Http/Controllers/LiveBoardOrganisationController.php')
h=read('BACKEND/app/Http/Controllers/LiveBoardHintController.php')
a=read('BACKEND/app/Http/Controllers/LiveBoardAccountController.php')
p=read('BACKEND/app/Http/Controllers/LiveBoardPersonalController.php')
m=read('BACKEND/database/migrations/2026_12_04_000333_add_liveboard_guest_security.php')
f=read('FRONTEND/src/OrganisationSettings.tsx')
class Wiring(unittest.TestCase):
 def test_guest_grants(self):
  for name in ['hintTicket','session','pages','page','save','presence','guestTurn','moderation']:
   self.assertIn('$this->grant(',g.split('function '+name+'(')[1].split('public function ')[0])
  self.assertIn("Security::read($lock);abort_unless($policy['guest_enabled']",g)
  self.assertIn("!$l->archived_at&&$this->projectOpen($l)",g)
 def test_invite(self):
  self.assertIn("Security::canConfigure($policy,$u->role)",g)
  self.assertIn("Security::permitsRole($policy,$v['role'])",g)
  self.assertIn("Security::read(true);abort_unless($policy['guest_enabled']",g)
  self.assertIn("now()->addHours($policy['session_hours'])",g)
  self.assertIn("now()->addHours($policy['invite_hours'])",g)
 def test_ceiling(self):
  self.assertIn("Security::capRole($policy,Turns::effective(Security::capRole",g)
  self.assertIn("if($a==='approve')abort_unless(Security::permitsRole($policy,'reviewer')",g)
  self.assertIn("abort_if($a==='edit'&&!Security::permitsRole($policy,'reviewer')",g)
 def test_admin(self):
  for s in ["Settings::canManage($fresh)","LiveBoardAccountPolicy::sessionAllowed($fresh","Hash::check","lockForUpdate()","where('version',$row->version)","confirm_guest_shutdown","confirm_role_change","organisation.guest.shutdown","organisation.guest.policy"]:
   self.assertIn(s,o)
  self.assertIn("securityHistory(Request $r){$this->actor($r,true)",o)
  self.assertIn("whereNull('revoked_at')->update(['revoked_at'=>now()",o)
 def test_hint(self):
  self.assertIn("LiveBoardGuestSecurity::read()['guest_enabled']",h)
  self.assertIn("where('kind','guest')->delete()",o)
  for source in [a,p]:self.assertIn("where('kind','registered')->where('actor_id'",source)
 def test_defaults(self):
  for s in ["boolean('guest_enabled')->default(true)","boolean('tutor_invites')->default(true)","string('guest_max_role',8)->default('editor')","unsignedSmallInteger('guest_invite_hours')->default(720)","unsignedSmallInteger('guest_session_hours')->default(4)"]:self.assertIn(s,m)
 def test_ui(self):
  for s in ['confirm_guest_shutdown:shutdown','confirm_role_change:cap','window.confirm','New guest session duration','Maximum invitation duration','Maximum guest role','Administrator password']:self.assertIn(s,f)
 def test_scope(self):
  baseline=dict((name,sha) for sha,name in (l.split('  ',1) for l in read('CHECKS/v2933-baseline-sha256.txt').splitlines()))
  actual={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for d in ['FRONTEND','BACKEND','REALTIME'] for p in (root/d).rglob('*') if p.is_file()}
  expected=set(read('CHECKS/v2933-changed-files.txt').splitlines())
  self.assertEqual(set(baseline)-set(actual),set())
  self.assertEqual({k for k,v in actual.items() if baseline.get(k)!=v},expected)
if __name__=='__main__':unittest.main(verbosity=2)
