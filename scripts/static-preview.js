// Servidor estatico so para conferir CSS no navegador, sem banco nem API.
// Nao entra no deploy: o server.js de producao segue sendo o unico ponto de entrada.
const express = require('express');
const path = require('path');
const app = express();
app.use(express.static(path.join(__dirname, '../frontend')));
app.listen(4173, () => console.log('preview estatico em http://localhost:4173'));
