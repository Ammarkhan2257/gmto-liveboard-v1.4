<?php
// Pure PHP roundtrip tests with installed original Scene.php, no Laravel/DB.
use App\Support\{Scene,LiveBoardAssetCodec as Codec};
require ($argv[1]??throw new RuntimeException('Pass installed app/Support/Scene.php'));
require __DIR__.'/../BACKEND/app/Support/LiveBoardAssetCodec.php';
$n=0;$db=[];$writes=0;
$put=function($lesson,$assets)use(&$db,&$writes){foreach($assets as $hash=>$raw)if(!isset($db[$lesson][$hash])){$db[$lesson][$hash]=$raw;$writes++;}};
$get=function($lesson,$hashes)use(&$db){return array_intersect_key($db[$lesson]??[],array_flip($hashes));};
function check($ok,$name){global $n;if(!$ok)throw new RuntimeException($name);echo 'PASS '.$name.PHP_EOL;$n++;}
function denied($fn,$name){try{$fn();}catch(RuntimeException $e){check(true,$name);return;}throw new RuntimeException('Expected rejection: '.$name);}
function fileData($id,$raw){return (object)['id'=>$id,'mimeType'=>'image/png','dataURL'=>$raw,'created'=>10];}
function scene($files,$elements=[]){return Scene::encode((object)['type'=>'excalidraw','version'=>2,'elements'=>$elements,'appState'=>(object)['viewBackgroundColor'=>'#ffffff'],'files'=>(object)$files]);}
$data='data:image/png;base64,'.str_repeat('A',16384);$hash=hash('sha256',$data);
$raw=scene(['a'=>fileData('a',$data),'b'=>fileData('b',$data)]);
$stored=Codec::pack(1,$raw,$put);
check(Codec::packed($stored)&&strlen($stored)<strlen($raw)&&$writes===1,'two same-lesson image IDs deduplicate');
check(Codec::unpack(1,$stored,$get)===$raw,'exact scene bytes roundtrip');
check(Codec::pack(1,$raw,$put)===$stored&&$writes===1,'repeat revision does not duplicate asset');
$other=Codec::pack(2,$raw,$put);check($writes===2&&Codec::unpack(2,$other,$get)===$raw,'same content on another lesson stored separately');
denied(fn()=>Codec::unpack(2,$stored,$get),'foreign lesson envelope denied');
denied(fn()=>Codec::unpack(1,$stored,fn()=>[]),'missing payload denied');
denied(fn()=>Codec::unpack(1,$stored,fn()=>[$hash=>'corrupt']),'corrupt payload denied');
$bad=json_decode($stored);$bad->refs->a='not-hash';denied(fn()=>Codec::unpack(1,json_encode($bad),$get),'bad hash denied');
$bad=json_decode($stored);$bad->scene->files->a->dataURL=$data;denied(fn()=>Codec::unpack(1,json_encode($bad),$get),'unexpected inline ref denied');
check(Codec::unpack(1,$raw,$get)===$raw,'legacy data unchanged');
check(Codec::pack(1,Scene::blank(),$put)===Scene::blank(),'blank scene not compacted');
$tiny=scene(['a'=>fileData('a','data:image/png;base64,AAAA')]);check(Codec::pack(1,$tiny,$put)===$tiny,'small payload not compacted');
$styled=json_decode($raw);$styled->extra=true;$legacy=json_encode($styled);check(Codec::pack(1,$legacy,$put)===$legacy,'noncanonical native row left intact');
$next=scene(['a'=>fileData('a',$data),'b'=>fileData('b',$data),'new'=>fileData('new','data:image/png;base64,'.str_repeat('B',2048))],[(object)['id'=>'shape','type'=>'rectangle','x'=>1,'y'=>2,'width'=>3,'height'=>4]]);
$delta=Codec::delta($next,$raw);check($delta!==null&&count(get_object_vars($delta['asset_delta']))===2&&$delta['asset_scene_hash']===hash('sha256',$next),'delta manifest scope and full fingerprint');
$hydrated=$delta['scene'];foreach($delta['asset_delta'] as $id=>$h)$hydrated=str_replace(json_encode('gmto-asset-ref:'.$h.':'.$id),json_encode($data,JSON_UNESCAPED_SLASHES),$hydrated);
check($hydrated===$next,'exact delta representation reconstructs current native scene');
check(Codec::delta($tiny,Scene::blank())===null,'no unchanged images no delta');
check(Scene::merge($raw,Codec::unpack(1,$stored,$get),$next)===$next,'native merge semantics unchanged');
echo "$n/$n codec assertions passed\n";
