import { ArkFile } from "../src/core/model/ArkFile";
import { MethodSignature } from "../src/core/model/ArkSignature";
import { ArkMethod } from "../src/core/model/ArkMethod";

/**
 * 通过ArkFile、行号和列号获取该位置所在的所有ArkMethod的MethodSignature
 * 默认使用模糊匹配，支持区间查找
 * 
 * @param arkFile 要搜索的ArkFile
 * @param line 行号（1-based）
 * @param column 列号（1-based）
 * @returns 匹配的方法签名数组，如果没有找到则返回空数组
 */
export function findArkMethodSignatureByPosition(
    arkFile: ArkFile, 
    line: number, 
    column: number
): MethodSignature[] {
    const signatures: MethodSignature[] = [];
    const classes = arkFile.getClasses();

    for (const arkClass of classes) {
        const methods = arkClass.getMethods(true); // 包含生成的方法
        
        for (const method of methods) {
            // 检查方法实现位置
            const implSig = method.getImplementationSignature();
            if (implSig && isPositionInMethodRange(method, line, column)) {
                signatures.push(implSig);
            }

            // 检查方法声明位置
            const declareSignatures = method.getDeclareSignatures();
            if (declareSignatures) {
                for (const declareSig of declareSignatures) {
                    if (isPositionInMethodRange(method, line, column)) {
                        signatures.push(declareSig);
                    }
                }
            }
        }
    }

    return signatures;
}

/**
 * 检查指定位置是否在方法范围内
 */
function isPositionInMethodRange(
    method: ArkMethod,
    targetLine: number,
    targetColumn: number
): boolean {
    // 检查方法实现位置
    const methodLine = method.getLine();
    const methodColumn = method.getColumn();
    
    if (methodLine !== null && methodColumn !== null) {
        // 模糊匹配：允许前后2行的误差
        const lineTolerance = 2;
        const columnTolerance = 10;
        
        const lineDiff = Math.abs(methodLine - targetLine);
        const columnDiff = Math.abs(methodColumn - targetColumn);
        
        if (lineDiff <= lineTolerance && columnDiff <= columnTolerance) {
            return true;
        }
    }

    // 检查方法体内部位置
    if (method.getBody() && method.getBody()?.getCfg()) {
        const cfg = method.getBody()!.getCfg();
        for (const stmt of cfg.getStmts()) {
            const positionInfo = stmt.getOriginPositionInfo();
            const stmtLine = positionInfo.getLineNo();
            const stmtColumn = positionInfo.getColNo();
            
            if (stmtLine !== null && stmtColumn !== null && stmtLine !== -1 && stmtColumn !== -1) {
                const lineDiff = Math.abs(stmtLine - targetLine);
                const columnDiff = Math.abs(stmtColumn - targetColumn);
                
                // 模糊匹配：允许前后2行，10列的误差
                if (lineDiff <= 2 && columnDiff <= 10) {
                    return true;
                }
            }
        }
    }

    return false;
}

// Usage example:
// let result = findArkMethodSignatureByPosition(scene.getFiles()[0], 21, 1);
// console.log("找到的方法签名数量:", result.length);
// for (const sig of result) {
//     console.log(sig.toString());
// }
