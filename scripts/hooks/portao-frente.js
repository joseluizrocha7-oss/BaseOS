#!/usr/bin/env node
'use strict';

// Hook Stop — portão automático da frente. Hook de conveniência: falha ABERTA (ADR 0006).
// Roda verificacao.frente quando o agente tenta encerrar e bloqueia só com falha real de gate.
// Sem verificacao.frente no baseos.config.json, não faz nada. Desligar: BASEOS_PORTAO_FRENTE=0.
const { executar } = require('../lib/portao-frente');

executar();
