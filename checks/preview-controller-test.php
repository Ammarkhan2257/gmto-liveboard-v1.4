<?php
// Isolated controller execution against fake request/query/response primitives.
// This is not a Laravel or database integration test.
namespace Illuminate\Http { class Request {function __construct(private $u,private $v){}function user(){return $this->u;}function validate($rules){return $this->v;}} }
namespace Illuminate\Support\Facades {
 class DB {public static array $rows=[],$reads=[];static function table($name){return new Query($name);}}
 class Query {private array $where=[];function __construct(private string $name){}function where($key,$value=null){$this->where=is_array($key)?$key:[$key=>$value];return $this;}function orderBy($k){return $this;}function first($cols=['*']){DB::$reads[]=[$this->name,$cols];$rows=array_filter(DB::$rows[$this->name]??[],fn($r)=>array_reduce(array_keys($this->where),fn($ok,$k)=>$ok&&$r[$k]===$this->where[$k],true));$r=reset($rows);return $r?(object)($cols===['*']?$r:array_intersect_key($r,array_flip($cols))):null;}function exists(){return $this->first()!==null;}}
}
namespace App\Http\Controllers {class Controller{}}
namespace {
 use Illuminate\Http\Request;use Illuminate\Support\Facades\DB;use App\Http\Controllers\LiveBoardController;
 class HttpFail extends \RuntimeException{}function abort_if($x,$status,$m=''){if($x)throw new HttpFail($m,$status);}function abort_unless($x,$status,$m=''){abort_if(!$x,$status,$m);}class Reply{public $body,$headers=[];function json($v){$this->body=$v;return $this;}function header($k,$v){$this->headers[$k]=$v;return $this;}}function response(){return new Reply();}
 require $argv[1];
 // v2.9.35 legacy preview path now delegates to the asset service.
 require_once __DIR__.'/../BACKEND/app/Support/LiveBoardAssetCodec.php';
 require_once __DIR__.'/../BACKEND/app/Support/LiveBoardAssets.php';
 $u=(object)['id'=>7,'role'=>'tutor','enabled'=>true];$c=new LiveBoardController();$n=0;function check($x,$label){global $n;if(!$x)throw new \RuntimeException($label);$n++;echo "PASS $label\n";}function request($v,$u){global $c;DB::$reads=[];return $c->preview(new Request($u,$v),11);}function sceneRead(){return count(array_filter(DB::$reads,fn($x)=>$x[0]==='lb_pages'&&in_array('scene',$x[1],true)));}
 DB::$rows=['lb_lessons'=>[['id'=>11,'room_id'=>2]],'lb_rooms'=>[['id'=>2]],'lb_members'=>[['room_id'=>2,'user_id'=>7]],'lb_pages'=>[['id'=>110,'lesson_id'=>11,'revision'=>0,'scene'=>'scene-data']]];
 $r=request(['viewer'=>7],$u);check($r->body['scene']==='scene-data'&&$r->body['viewer_id']===7&&$r->body['page_id']===110&&!$r->body['unchanged'],'full authorized preview');check(sceneRead()===1,'first preview reads scene');check($r->headers['Cache-Control']==='private, no-store','private no-store response');
 $r=request(['viewer'=>7,'page_id'=>110,'revision'=>0],$u);check($r->body['unchanged']===true&&$r->body['scene']===null,'same revision omits scene');check(sceneRead()===0,'unchanged path never selects scene');
 foreach([['page_id'=>110,'revision'=>1],['page_id'=>109,'revision'=>0]] as $v){$r=request(['viewer'=>7]+$v,$u);check(!$r->body['unchanged']&&$r->body['scene']==='scene-data','changed page or revision returns full data');}
 $r=request([], $u);check(!$r->body['unchanged']&&$r->body['scene']==='scene-data','legacy request returns full data');
 foreach([[['viewer'=>8],$u,403],[['viewer'=>7],(object)['id'=>7,'role'=>'tutor','enabled'=>false],401],[['viewer'=>9],(object)['id'=>9,'role'=>'tutor','enabled'=>true],404]] as [$v,$who,$code]){try{request($v,$who);throw new \RuntimeException('Expected rejection');}catch(HttpFail $e){check($e->getCode()===$code&&sceneRead()===0,'denied request '.$code.' reads no scene');}}
 DB::$rows['lb_pages']=[];$r=request(['viewer'=>7,'page_id'=>110,'revision'=>0],$u);check(!$r->body['unchanged']&&$r->body['page_id']===null&&$r->body['scene']===null,'missing page does not reuse old cache');echo "$n/$n isolated controller assertions passed\n";
}
