<?php
require __DIR__.'/../BACKEND/app/Support/LiveBoardPresence.php';
use App\Support\LiveBoardPresence as P;
function check($name,$value){if(!$value)throw new RuntimeException('FAIL '.$name);echo 'PASS '.$name.PHP_EOL;}
check('first heartbeat',P::heartbeat([],1,100)===[1=>100]);
check('two distinct accounts',P::heartbeat([1=>100],2,105)===[1=>100,2=>105]);
check('same account tabs deduplicate',P::heartbeat([1=>100],1,105)===[1=>105]);
check('short disconnect retained',P::heartbeat([1=>100],2,119)===[1=>100,2=>119]);
check('expired account removed',P::heartbeat([1=>100],2,120)===[2=>120]);
check('invalid cache ignored',P::heartbeat(['invalid'=>100,1=>'100',2=>102,3=>99],4,100)===[3=>99,4=>100]);
$full=array_fill_keys(range(1,100),100);check('existing account can refresh at capacity',count(P::heartbeat($full,1,105))===100);
$rejected=false;try{P::heartbeat($full,101,105);}catch(OverflowException){$rejected=true;}check('capacity enforced',$rejected);
check('expired capacity reclaimed',P::heartbeat($full,101,121)===[101=>121]);
