<?php
namespace App\Support;
use InvalidArgumentException;
use RuntimeException;

/** Conservative, three-way merge of native Excalidraw scenes. Conflicts are never auto-overwritten. */
final class Scene {
    const MAX = 8 * 1024 * 1024;
    public static function blank(): string { return '{"type":"excalidraw","version":2,"elements":[],"appState":{"viewBackgroundColor":"#ffffff"},"files":{}}'; }
    public static function decode(string $raw): object {
        if (strlen($raw)>self::MAX) throw new InvalidArgumentException('Scene exceeds 8 MiB.');
        try {$s=json_decode($raw,false,64,JSON_THROW_ON_ERROR);} catch (\Throwable) {throw new InvalidArgumentException('Invalid scene JSON.');}
        if (!is_object($s)||($s->type??null)!=='excalidraw'||!is_array($s->elements??null)||count($s->elements)>10000||!is_object($s->files??null)||!is_object($s->appState??null)) throw new InvalidArgumentException('Invalid scene format.');
        $ids=[]; $types=['rectangle','diamond','ellipse','arrow','line','freedraw','text','image','frame','magicframe'];
        foreach($s->elements as $e){
            if(!is_object($e)||!is_string($e->id??null)||!preg_match('/^[A-Za-z0-9_-]{1,100}$/D',$e->id)||isset($ids[$e->id])||!in_array($e->type??null,$types,true)) throw new InvalidArgumentException('Invalid or unsupported drawing object.');
            $ids[$e->id]=true;
            foreach(['x','y','width','height'] as $k) if(!is_numeric($e->$k??null)||!is_finite((float)$e->$k)||abs((float)$e->$k)>1000000) throw new InvalidArgumentException('Invalid drawing bounds.');
            if(isset($e->link)&&$e->link!==null&&$e->link!=='') throw new InvalidArgumentException('External object links are disabled in this lab.');
        }
        if(count(get_object_vars($s->files))>100)throw new InvalidArgumentException('Too many images.');
        foreach($s->files as $id=>$f){
            if(!preg_match('/^[A-Za-z0-9_-]{1,100}$/D',(string)$id)||!is_object($f)||($f->id??null)!==(string)$id||!is_string($f->dataURL??null)||!in_array($f->mimeType??null,['image/png','image/jpeg','image/webp','image/gif'],true)||!str_starts_with($f->dataURL,'data:'.$f->mimeType.';base64,'))throw new InvalidArgumentException('Only embedded raster images are permitted.');
            $data=substr($f->dataURL,strpos($f->dataURL,',')+1);if(base64_decode($data,true)===false)throw new InvalidArgumentException('Invalid image encoding.');
        }
        foreach($s->elements as $e)if($e->type==='image'&&!($e->isDeleted??false)&&(!is_string($e->fileId??null)||!isset($s->files->{$e->fileId})))throw new InvalidArgumentException('Image data missing.');
        $bg=$s->appState->viewBackgroundColor??'#ffffff';
        if(!is_string($bg)||!preg_match('/^#[0-9a-fA-F]{3,8}$/D',$bg))$bg='#ffffff';
        return (object)['type'=>'excalidraw','version'=>2,'elements'=>$s->elements,'appState'=>(object)['viewBackgroundColor'=>$bg],'files'=>$s->files];
    }
    private static function canon(mixed $v): mixed {if(is_object($v)){ $a=get_object_vars($v);ksort($a);foreach($a as &$x)$x=self::canon($x);return (object)$a;} if(is_array($v))return array_map(self::canon(...),$v);return $v;}
    private static function same(mixed $a,mixed $b): bool {return json_encode(self::canon($a))===json_encode(self::canon($b));}
    private static function map(array $els): array {$m=[];foreach($els as $e)$m[$e->id]=$e;return $m;}
    private static function choose(mixed $b,mixed $c,mixed $n): mixed {
        if(self::same($b,$n))return $c;
        if(self::same($b,$c)||self::same($c,$n))return $n;
        throw new RuntimeException('Concurrent changes overlap. Keep your draft and reopen the saved page.');
    }
    public static function merge(string $base,string $current,string $next): string {
        $b=self::decode($base);$c=self::decode($current);$n=self::decode($next);
        // A current-base save can intentionally reorder or delete objects.
        if(self::same($b,$c))return self::encode($n);
        if(self::same($b,$n))return self::encode($c);
        $bm=self::map($b->elements);$cm=self::map($c->elements);$nm=self::map($n->elements);
        // Do not merge concurrent structural edits (delete, group, reorder, bindings) silently.
        $baseIds=array_keys($bm);$existingOrder=fn($m)=>array_values(array_filter(array_keys($m),fn($id)=>isset($bm[$id])));
        if($existingOrder($cm)!==$baseIds||$existingOrder($nm)!==$baseIds||array_slice(array_keys($cm),0,count($baseIds))!==$baseIds||array_slice(array_keys($nm),0,count($baseIds))!==$baseIds)throw new RuntimeException('Concurrent deletion or layer reordering; manual recovery required.');
        $out=[];
        foreach(array_unique(array_merge(array_keys($cm),array_keys($nm))) as $id){
            $e=self::choose($bm[$id]??null,$cm[$id]??null,$nm[$id]??null);if($e!==null)$out[]=$e;
        }
        // Reject concurrent structural changes to existing groups/bindings/indices, even on different objects.
        foreach($bm as $id=>$old)foreach(['groupIds','boundElements','containerId','frameId','startBinding','endBinding','index','isDeleted'] as $k){
            if(!self::same($old->$k??null,$cm[$id]->$k??null)||!self::same($old->$k??null,$nm[$id]->$k??null))throw new RuntimeException('Concurrent structural change; manual recovery required.');
        }
        $files=(object)[];foreach(array_unique(array_merge(array_keys(get_object_vars($b->files)),array_keys(get_object_vars($c->files)),array_keys(get_object_vars($n->files)))) as $id){$f=self::choose($b->files->$id??null,$c->files->$id??null,$n->files->$id??null);if($f!==null)$files->$id=$f;}
        // Concurrent appended elements may have colliding fractional indices. Reset only those additions;
        // the editor will assign indices when it restores the scene. Existing indices stay unchanged.
        foreach($out as $e)if(!isset($bm[$e->id]))$e->index=null;
        $c->elements=$out;$c->files=$files;$c->appState=self::choose($b->appState,$c->appState,$n->appState);
        return self::encode($c);
    }
    public static function encode(object $s): string { $raw=json_encode($s,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);self::decode($raw);return $raw; }
    public static function normalize(string $raw): string {return self::encode(self::decode($raw));}
}
