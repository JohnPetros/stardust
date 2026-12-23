import type {
  Declaracao,
  ResultadoParcialInterpretadorInterface,
} from '@designliquido/delegua'
import { Interpretador } from '@designliquido/delegua/interpretador'

import type { LspRunOptions } from '@stardust/core/global/types'

const TOO_MANY_STEPS_MESSAGE = 'O programa repetiu passos demais e foi interrompido'

export class DeleguaInterpretador extends Interpretador {
  constructor(funcaoDeSaida: (saida: string) => void, options?: LspRunOptions) {
    super('', false, funcaoDeSaida, funcaoDeSaida)

    if (options) {
      this.definirEntradas(options.inputs ?? [], funcaoDeSaida)
      this.definirLimiteDePassos(options.maxSteps)
    }
  }

  override async executar(declaracao: Declaracao): Promise<any> {
    const resultado = await super.executar(declaracao)

    if (resultado) {
      this.resultadoInterpretador.push(
        this.paraTexto(resultado) as unknown as ResultadoParcialInterpretadorInterface,
      )
    }

    return resultado
  }

  /** Answers each `leia` with the next input and writes `question → answer`. */
  private definirEntradas(
    entradas: string[],
    funcaoDeSaida: (saida: string) => void,
  ): void {
    let posicao = 0

    this.interfaceEntradaSaida = {
      question: (pergunta: string, responder: (resposta: string) => void) => {
        const entrada = entradas[posicao++] ?? ''
        funcaoDeSaida(`${pergunta} → ${entrada}`)
        responder(entrada)
      },
    }
  }

  /** The interpreter calls this on every pass of every loop. */
  private definirLimiteDePassos(limite?: number): void {
    if (limite === undefined) return

    let passos = 0

    this.funcaoVerificarIteracao = async () => {
      if (++passos > limite) throw new Error(TOO_MANY_STEPS_MESSAGE)
    }
  }
}
