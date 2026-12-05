<?php
// Supply the actual base application Scene.php as argv[1]. No Laravel runtime needed.
require $argv[1];require __DIR__.'/../BACKEND/app/Support/LiveBoardTemplateLibrary.php';
use App\Support\{Scene,LiveBoardTemplateLibrary as L};
$n=0;function ck($ok,$name){global $n;if(!$ok)throw new RuntimeException($name);$n++;echo "PASS $name\n";}
$items=L::catalogue();ck(count($items)===8,'eight master templates');ck(count(array_unique(array_column($items,'id')))===8,'unique template IDs');
foreach($items as $item){$id=$item['id'];$a=Scene::decode(L::scene($id));$b=Scene::decode(L::scene($id));ck(count($a->elements)>2&&count($a->elements)<100,"$id native scene validates");ck(count(get_object_vars($a->files))===0,"$id no assets or copied files");$ids=array_column($a->elements,'id');$ids2=array_column($b->elements,'id');ck(!array_intersect($ids,$ids2),"$id independent object IDs");ck(count(array_filter($a->elements,fn($e)=>$e->locked||$e->link!==null||$e->isDeleted))===0,"$id editable, no links or deleted elements");}
ck(L::title('  Lesson 1  ')==='Lesson 1','title trimmed');ck(L::title(str_repeat('a',120))===str_repeat('a',120),'title upper boundary');foreach(['','   ',str_repeat('a',121),"Bad\x00title"] as $i=>$bad){try{L::title($bad);$ok=false;}catch(InvalidArgumentException){$ok=true;}ck($ok,'invalid title '.$i);}
try{L::scene('../student-board');$ok=false;}catch(InvalidArgumentException){$ok=true;}ck($ok,'unknown template rejected');echo "$n assertions passed\n";
