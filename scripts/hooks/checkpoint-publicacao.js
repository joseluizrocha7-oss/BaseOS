#!/usr/bin/env node
'use strict';

// Hook PreToolUse (Bash) — trava de segurança. Recusa escrita pelo shell em
// _memoria/pendentes.md e pede confirmação para scripts de postagem; evento
// ilegível vira pergunta: o pior caso é uma confirmação a mais (ADR 0006).
const { executar, decidirComandoBash } = require('../lib/hooks');

executar(decidirComandoBash);
