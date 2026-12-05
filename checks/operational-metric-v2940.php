<?php
require __DIR__.'/../BACKEND/app/Support/LiveBoardOperationalMetric.php';
use App\Support\LiveBoardOperationalMetric as M;
function checkMetric($ok){if(!$ok)throw new RuntimeException('Metric assertion failed');}
checkMetric(M::operation('POST','lb/pages/{page}')==='save');
checkMetric(M::operation('POST','lb/guest/pages/{page}')==='save');
checkMetric(M::operation('GET','lb/pages/123?secret=value')===null);
checkMetric(M::operation('GET','lb/guest/lessons/{lesson}/pages')==='board_open');
checkMetric(M::operation('POST','api/liveboard/board-check')==='realtime_check');
checkMetric(M::operation('GET','other')===null);
checkMetric(M::record('save',409,123.4,10)===['type'=>'gmto_liveboard_http_v1','operation'=>'save','status'=>409,'elapsed_ms'=>123,'sample_percent'=>10]);
checkMetric(M::record('save',null,INF,0)['status']===null);
checkMetric(M::record('save',200,-1,1000)['sample_percent']===100);
try {M::record('private-data',200,2,10);throw new RuntimeException('Accepted unsafe label');} catch(InvalidArgumentException){}
echo "10 metric policy checks passed\n";
