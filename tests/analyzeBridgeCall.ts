import { ArkAssignStmt, ArkInvokeStmt, ArkPtrInvokeExpr, ArkStaticInvokeExpr, ArkInstanceInvokeExpr,CallGraph, CallGraphBuilder, DefUseChain, Local, Scene, SceneConfig, ArkFile, ArkNewExpr } from "../src";
import * as fs from 'fs';
import * as path from 'path';
import { StringConstant } from "../src/core/base/Constant";
 const projectDir = "/Users/bytedance/File/openharmony/OneAppBench/UILayout/LayoutStateLossOnResize";
// const projectDir = "/Users/bytedance/File/openharmony/douyin_main_frame_lynx/apps/aweme_museum/src/pages/share_popup";

// 初始化配置和场景
const config = new SceneConfig();
config.buildFromProjectDir(projectDir);

const scene = new Scene();
scene.buildSceneFromProjectDir(config);
scene.inferTypes();

// 构建调用图
let callGraph = new CallGraph(scene);
let callGraphBuilder = new CallGraphBuilder(callGraph, scene);
callGraphBuilder.buildCHA4WholeProject(true);
callGraph.dump2Json('out/cha_dummy_main_all.json');

// 创建存储结果的数组
const bridgeCallResults: { ArkFile: string; bridgecall: string; param: Array<string> }[] = [];

// 处理参数并添加到结果数组x
function processArgument(arg: any[], arkfile: ArkFile, cfg: any) {
    let filePath = arkfile.getFilePath();
    let callName = [];
    let param = [] as Array<string>;
    if (arg[0] instanceof StringConstant) {
        callName.push(arg[0].toString());
    } else {
        const chains: DefUseChain[] = [];
        for (const chain of cfg?.getDefUseChains() || []) {
            if (chain.value == arg[0] && !chains.includes(chain)) {
                if (chain.def instanceof ArkAssignStmt) {
                    callName.push((chain.def as ArkAssignStmt).getRightOp().toString());
                }
                chains.push(chain);
            }
        }
    }
    if(arg.length > 1 && arg[1] instanceof Local && arg[1].getDeclaringStmt() instanceof ArkAssignStmt && (arg[1].getDeclaringStmt() as ArkAssignStmt).getRightOp() instanceof ArkNewExpr) {
        let newExpr = (arg[1].getDeclaringStmt() as ArkAssignStmt).getRightOp() as ArkNewExpr;
        let classSignature = newExpr.getClassType().getClassSignature();
        let arkclass = arkfile.getClassWithName(classSignature.getClassName());
        let fields = arkclass?.getFields();
        for(let field of fields || []) {
            param.push(field.getCode());
        }
    }
    if(callName.length > 0){
        for(let name of callName) {
            bridgeCallResults.push({
                ArkFile: filePath,
                bridgecall: name,
                param: param,
            });
        }
    }
}

// 处理 ArkPtrInvokeExpr 类型的调用
function processPtrInvokeExpr(expr: ArkPtrInvokeExpr, arkfile: ArkFile, cfg: any) {
    const funPtr = expr.getFuncPtrLocal();
    if (funPtr instanceof Local && funPtr.getName() === "bridgeCall") {
        if (expr.getArgs().length > 0) {
            processArgument(expr.getArgs(), arkfile, cfg);
        }
    }
}

// 处理 ArkStaticInvokeExpr 类型的调用
function processStaticInvokeExpr(expr: ArkStaticInvokeExpr, arkfile: ArkFile, cfg: any) {
    const methodName = expr.getMethodSignature().getMethodSubSignature().getMethodName();
    if (methodName === "bridgeCall") {
        if (expr.getArgs().length > 0) {
            processArgument(expr.getArgs(), arkfile, cfg);
        }
    }
}

function processInstanceInvokeExpr(expr: ArkInstanceInvokeExpr, arkfile: ArkFile, cfg: any) {
    const methodName = expr.getMethodSignature().getMethodSubSignature().getMethodName();
    let declaringStmt = expr.getBase().getDeclaringStmt();
    if (methodName === "call" && declaringStmt instanceof ArkAssignStmt && (declaringStmt as ArkAssignStmt).getRightOp().toString().includes("NativeModules") && (declaringStmt as ArkAssignStmt).getRightOp().toString().includes("bridge")) {
        if (expr.getArgs().length > 0) {
            processArgument(expr.getArgs(), arkfile, cfg);
        }
    }
}

// 遍历场景中的所有文件、类和方法
for (const arkfile of scene.getFiles()) {
    
    for (const arkclass of arkfile.getClasses()) {
        for (const arkmethod of arkclass.getMethods()) {
            const body = arkmethod.getBody();
            const cfg = body?.getCfg();
            
            if (!cfg) continue;
            
            cfg.buildDefUseChain();
            
            for (const block of cfg.getBlocks()) {
                for (const stmt of block.getStmts()) {
                    if (stmt instanceof ArkAssignStmt) {
                        const rightOp = stmt.getRightOp();
                        if (rightOp instanceof ArkPtrInvokeExpr) {
                            processPtrInvokeExpr(rightOp, arkfile, cfg);
                        } else if (rightOp instanceof ArkStaticInvokeExpr) {
                            processStaticInvokeExpr(rightOp, arkfile, cfg);
                        } else if (rightOp instanceof ArkInstanceInvokeExpr) {
                            processInstanceInvokeExpr(rightOp, arkfile, cfg);
                        }
                    } else if (stmt instanceof ArkInvokeStmt) {
                        const invokeExpr = stmt.getInvokeExpr();
                        if (invokeExpr instanceof ArkPtrInvokeExpr) {
                            processPtrInvokeExpr(invokeExpr, arkfile, cfg);
                        } else if (invokeExpr instanceof ArkStaticInvokeExpr) {
                            processStaticInvokeExpr(invokeExpr, arkfile, cfg);
                        } else if (invokeExpr instanceof ArkInstanceInvokeExpr) {
                            processInstanceInvokeExpr(invokeExpr, arkfile, cfg);
                        }
                    }
                }
            }
        }
    }
}

// 确保输出目录存在并写入结果
function saveResults(results: any[], outputPath: string) {
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf-8');
    console.log(`已将 ${results.length} 个 bridgeCall 结果写入到 ${outputPath}`);
}

saveResults(bridgeCallResults, 'out/bridgecall.json');

debugger