import { CallGraph, CallGraphBuilder, LOG_LEVEL, LOG_MODULE_TYPE, Logger, Scene, SceneConfig } from "../src";
import { Sdk } from "../src/Config";

const logPath = 'out/ArkAnalyzer.log';
const logger = Logger.getLogger(LOG_MODULE_TYPE.TOOL, 'basicCG');
Logger.configure(logPath, LOG_LEVEL.ERROR, LOG_LEVEL.ERROR);

const projectDir = "/Users/bytedance/File/openharmony/DouyinHarmony";
const config = new SceneConfig();
// let sdk: Sdk = {
//     name: "ohos",
//     path: '/Applications/DevEco-Studio.app/Contents/sdk/default/openharmony/ets',
//     moduleName: "",
// };
// config.getSdksObj().push(sdk);

config.buildFromProjectDir(projectDir);

const scene = new Scene();
scene.buildSceneFromProjectDir(config);
scene.inferTypes();

logger.info('scene built.');

let callGraph = new CallGraph(scene);
let callGraphBuilder = new CallGraphBuilder(callGraph, scene);
callGraphBuilder.buildCHA4WholeProject(true);
callGraph.dump2Json('out/cha_douyin_main_all.json');
callGraph.dump('out/cha_douyin_main_all.dot');

debugger;