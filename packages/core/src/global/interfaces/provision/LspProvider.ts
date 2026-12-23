import type { CodeInput, LspCompletion, LspRunOptions } from '../../domain/types'
import type { LspResponse } from '../../responses'

export interface LspProvider {
  run(code: string, options?: LspRunOptions): Promise<LspResponse>
  addInputs(codeInput: CodeInput, code: string): Promise<string>
  addFunctionCall(
    functionName: string,
    functionParams: unknown[],
    code: string,
  ): Promise<string>
  buildFunction(functionName: string, functionParamsNames: string[]): string
  getFunctionName(code: string): string | null
  getFunctionParamsNames(code: string): string[]
  getInput(code: string): string | null
  getCompletions(code: string): LspCompletion[]
  translateToLsp(jsCode: unknown): Promise<string>
  translateToJs(lspCode: string): Promise<string>
  getInputsCount(code: string): number
  performSyntaxAnalysis(code: string): Promise<LspResponse>
  performSemanticAnalysis(code: string): Promise<LspResponse>
}
