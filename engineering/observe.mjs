import { observe, observeHistory } from './core/observe.mjs';
try {
  const args=process.argv.slice(2);
  let report;
  if(args.length===2&&args[0]==='--history')report={schema:1,mode:'observe-history',samples:observeHistory({head:args[1]})};
  else if(args.length===2)report=observe({base:args[0],head:args[1]});
  else throw new Error('Usage: node engineering/observe.mjs BASE_SHA HEAD_SHA | --history HEAD_SHA');
  console.log(JSON.stringify(report,null,2));
}catch{
  // Fail the observation on operational errors, not on findings. Avoid leaking
  // raw Git output or malformed data in CI logs.
  console.error('Observation unavailable: invalid input, unsupported Git data, or Git/scan failure.');
  process.exitCode=1;
}
