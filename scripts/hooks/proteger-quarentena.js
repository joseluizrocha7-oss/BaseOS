#!/usr/bin/env node
'use strict';

// Hook PreToolUse (Edit|Write|MultiEdit) — trava de segurança, falha fechado.
// _memoria/pendentes.md só é escrita pelo npm run memoria (ADR 0005 e 0006).
const { executar, decidirEscritaQuarentena } = require('../lib/hooks');

executar(decidirEscritaQuarentena);
