#!/usr/bin/env node
'use strict';

// Hook PreToolUse (Bash e PowerShell) — nega só o apagar recursivo sem volta: raiz
// do disco, pasta pessoal, .git e raiz de repositório. Falha ABERTA: evento ilegível
// não decide, para nunca travar limpeza legítima (ADR 0006).
const { executar } = require('../lib/hooks');
const { decidirApagarRecursivo } = require('../lib/apagar');

executar(decidirApagarRecursivo);
