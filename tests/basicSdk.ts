import { LOG_LEVEL, LOG_MODULE_TYPE, Logger, Scene, SceneConfig } from "../src";
import { Sdk } from "../src/Config";

const logPath = 'out/ArkAnalyzer.log';
const logger = Logger.getLogger(LOG_MODULE_TYPE.TOOL, 'basicSdk');
Logger.configure(logPath, LOG_LEVEL.ERROR, LOG_LEVEL.ERROR);

const projectDir = "/Users/bytedance/File/openharmony/NewProject";
const config = new SceneConfig();
let sdk: Sdk = {
    name: "ohos",
    path: '/Applications/DevEco-Studio.app/Contents/sdk/default/openharmony/ets',
    moduleName: "",
};
config.getSdksObj().push(sdk);

config.buildFromProjectDir(projectDir);

const scene = new Scene();
scene.buildSceneFromProjectDir(config);
scene.inferTypes();

logger.info('scene built.');

debugger