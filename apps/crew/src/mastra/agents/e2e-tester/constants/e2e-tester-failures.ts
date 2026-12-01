export const E2E_TESTER_FAILURES = {
  timeout: 'O teste E2E excedeu o tempo limite de 75 minutos.',
  cancelled: 'O teste E2E foi cancelado.',
  invalid_plan: 'O plano de testes gerado não passou na validação.',
  browser_unavailable: 'O navegador de teste não está disponível.',
  explorer_credentials_missing:
    'A credencial da conta Explorer não está configurada no Crew.',
  invalid_output: 'A saída do teste E2E não passou na validação.',
  workflow_failed: 'O fluxo de teste E2E falhou.',
  interrupted: 'O teste E2E foi interrompido antes de terminar.',
} as const
