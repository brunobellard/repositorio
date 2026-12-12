/**
 * Sem internet, o PostHog faz console.error a cada envio que falha (a biblioteca não tem opção para
 * desligar), e no modo de desenvolvimento isso vira o aviso vermelho do React Native. Na falha de rede
 * o PostHog mantém os eventos na fila (na memória, enquanto o app está aberto) e tenta de novo, então
 * esconde só esse caso; erro de resposta do servidor do PostHog continua aparecendo. A mensagem segue
 * no terminal do Expo.
 */
export const POSTHOG_OFFLINE_LOG = /^Error while flushing PostHog \[?PostHogFetchNetworkError\b/;
