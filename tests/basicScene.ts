import { LOG_LEVEL, LOG_MODULE_TYPE, Logger, Scene, SceneConfig } from "../src";

const logPath = 'out/ArkAnalyzer.log';
const logger = Logger.getLogger(LOG_MODULE_TYPE.TOOL, 'basicScene');
Logger.configure(logPath, LOG_LEVEL.ERROR, LOG_LEVEL.ERROR);

const projectDir = "/Users/bytedance/File/openharmony/DouyinHarmony";
const config = new SceneConfig();

config.buildFromProjectDir(projectDir);

const scene = new Scene();
scene.buildSceneFromProjectDir(config);
scene.inferTypes();

debugger;