import { ArkFile, CallGraph, CallGraphBuilder, LOG_LEVEL, LOG_MODULE_TYPE, Logger, Scene, SceneConfig } from "../src";
import { Sdk } from "../src/Config";


const logPath = 'out/ArkAnalyzer.log';
const logger = Logger.getLogger(LOG_MODULE_TYPE.TOOL, 'fileDepTest');
Logger.configure(logPath, LOG_LEVEL.ERROR, LOG_LEVEL.ERROR);

const projectDir = "/Users/bytedance/File/openharmony/DouyinHarmony";
const config = new SceneConfig();
let sdk: Sdk = {
    name: "ohos",
    path: '/Applications/DevEco-Studio.app/Contents/sdk/default/openharmony/ets',
    moduleName: "",
};
config.getSdksObj().push(sdk);

config.buildFromProjectFiles("DouyinHarmony", projectDir, ["/Users/bytedance/File/openharmony/DouyinHarmony/business_modules/basic_product/feed_modules/src/main/ets/lpp/biz/general/LPPPAlarmCountDownItem.ets", "/Users/bytedance/File/openharmony/DouyinHarmony/business_modules/basic_product/feed_modules/src/main/ets/lpp/biz/general/LPPDownloadItem.ets"]);

const scene = new Scene();
scene.buildSceneFromProjectDir(config);
scene.inferTypes();

let files: ArkFile[] = scene.getFiles();
let allFiles: string[] = [];
files.forEach(file => {
    allFiles.push(file.getFilePath());
});

files.forEach(file => {
    let importInfos = file.getImportInfos();
    importInfos.forEach(importInfo => {
        allFiles.push(importInfo.getDeclaringArkFile().getFilePath());
    });
});

const newConfig = new SceneConfig();
newConfig.getSdksObj().push(sdk);
newConfig.buildFromProjectFiles("DouyinHarmony", projectDir, allFiles);
const newScene = new Scene();
newScene.buildSceneFromProjectDir(newConfig);
newScene.inferTypes();

logger.info('scene built.');

let callGraph = new CallGraph(newScene);
let callGraphBuilder = new CallGraphBuilder(callGraph, newScene);
callGraphBuilder.buildCHA4WholeProject(true);
callGraph.dump2Json('out/cg-from-files.json');
callGraph.dump('out/cg-from-files.dot');

debugger;