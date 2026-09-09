/**
 * Senha inicial legível: fácil de ditar no WhatsApp e ainda assim aleatória.
 * Mesma lista de palavras e o mesmo formato do `senhaAleatoria()` do app.js.
 */
const PALAVRAS = ['Rota', 'Frota', 'Carga', 'Entrega', 'Trilha', 'Motor', 'Estrada', 'Pátio'];

export function senhaAleatoria(): string {
  const p = PALAVRAS[Math.floor(Math.random() * PALAVRAS.length)];
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${p}@${n}`;
}
