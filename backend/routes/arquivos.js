// backend/routes/arquivos.js — entrega os arquivos guardados fora do banco
//
// Uma rota só, e ela existe por um motivo específico: `<img src>` não manda
// cabeçalho de autenticação. Quem autoriza aqui é o TOKEN no endereço, emitido
// por quem já conferiu a permissão — a mesma rota que antes devolvia a foto
// dentro do JSON.
//
// Por isso esta rota não usa `autenticar`: se usasse, nenhuma imagem
// carregaria na tela. O token dura 30 minutos, vale para UM arquivo, e não
// serve como token de sessão (o campo `tipo` os separa).

const router = require('express').Router();
const arquivos = require('../lib/arquivos');

// GET /api/arquivos/:token
router.get('/arquivos/:token', async (req, res) => {
  let ref;
  try {
    ref = arquivos.chaveDoToken(req.params.token);
  } catch {
    // Expirado ou adulterado dão a mesma resposta: um não diz mais que o outro.
    return res.status(403).json({ erro: 'Este link de arquivo não vale mais. Recarregue a tela.' });
  }

  try {
    const { tipo, bytes } = await arquivos.ler(ref);
    res.setHeader('Content-Type', tipo);
    res.setHeader('Content-Length', bytes.length);
    // `private`: o arquivo é de uma pessoa, não pode ficar em cache de proxy.
    // Dez minutos é menos que o token, então nenhum cache sobrevive a ele.
    res.setHeader('Cache-Control', 'private, max-age=600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Mesma razão de routes/materiais.js: o `frame-ancestors 'none'` da CSP
    // do app vale para esta resposta também, e sem isto o PDF do comprovante
    // não aparece dentro do `<iframe>` que a tela abre. Só passa a ser
    // visível com o R2 ligado — sem ele o arquivo vai como `data:` URL, que
    // não carrega cabeçalho nenhum, e por isso o problema estava dormindo.
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
    // Baixar em vez de abrir, quando a tela pedir (o PDF do espelho).
    if (req.query.baixar) {
      const nome = String(req.query.nome || 'arquivo').replace(/[^\w.\- ]/g, '') || 'arquivo';
      res.setHeader('Content-Disposition', `attachment; filename="${nome}"`);
    }
    res.end(bytes);
  } catch (e) {
    console.error('GET /arquivos:', e.message);
    res.status(502).json({ erro: 'Não consegui buscar o arquivo agora. Tente de novo.' });
  }
});

module.exports = router;
