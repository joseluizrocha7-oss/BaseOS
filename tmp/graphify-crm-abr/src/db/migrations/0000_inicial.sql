CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auditoria" (
	"id" serial PRIMARY KEY NOT NULL,
	"corretora_id" integer,
	"autor_id" text,
	"autor_email" text,
	"acao" text NOT NULL,
	"tabela" text NOT NULL,
	"registro_id" text,
	"campos_tocados" jsonb,
	"ip" text,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "beneficiarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"nome" text,
	"data_nascimento" timestamp,
	"parentesco" text,
	"vinculo" text,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comissoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"descricao" text,
	"parcela" integer,
	"valor_esperado" numeric(10, 2),
	"data_esperada" timestamp,
	"valor_pago" numeric(10, 2),
	"data_pagamento" timestamp,
	"status" text DEFAULT 'pendente' NOT NULL,
	"estornado_em" timestamp,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consentimentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer,
	"finalidade" text NOT NULL,
	"texto_exibido" text NOT NULL,
	"versao_politica" text NOT NULL,
	"aceito" boolean NOT NULL,
	"ip" text,
	"user_agent" text,
	"origem" text,
	"revogado_em" timestamp,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "corretoras" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"razao_social" text,
	"cnpj" text,
	"susep" text,
	"versao_politica" text DEFAULT '1.0' NOT NULL,
	"retencao_lead_dias" integer DEFAULT 365 NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"beneficiario_id" integer,
	"tipo" text NOT NULL,
	"status" text DEFAULT 'pendente' NOT NULL,
	"valido_ate" timestamp,
	"recebido_em" timestamp,
	"observacao" text
);
--> statement-breakpoint
CREATE TABLE "lead_eventos" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"autor_id" text,
	"tipo" text,
	"descricao" text,
	"vence_em" timestamp,
	"concluido_em" timestamp,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"corretora_id" integer NOT NULL,
	"corretor_id" text,
	"nome" text NOT NULL,
	"telefone" text,
	"email" text,
	"cidade" text,
	"cep" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_term" text,
	"gclid" text,
	"pagina_entrada" text,
	"canal" text,
	"modalidade" text,
	"vidas" integer,
	"orcamento_pretendido" numeric(10, 2),
	"cnpj" text,
	"razao_social" text,
	"cnpj_situacao" text,
	"cnpj_abertura" timestamp,
	"cnpj_cnae" text,
	"profissao" text,
	"entidade_classe" text,
	"plano_anterior_operadora" text,
	"plano_anterior_inicio" timestamp,
	"plano_anterior_cancelado_em" timestamp,
	"estrategia_carencia" text,
	"operadora_id" integer,
	"plano_cotado" text,
	"acomodacao" text,
	"coparticipacao" boolean,
	"cotacao_enviada_em" timestamp,
	"proximo_follow_up" timestamp,
	"numero_proposta" text,
	"protocolo_operadora" text,
	"transmitida_em" timestamp,
	"pendencia_texto" text,
	"pendencia_prazo" timestamp,
	"dps_assinada_em" timestamp,
	"tem_cpt" boolean,
	"vigencia_prevista" timestamp,
	"vigencia_inicio" timestamp,
	"mensalidade" numeric(10, 2),
	"dia_vencimento" integer,
	"primeira_mensalidade_paga_em" timestamp,
	"fim_janela_estorno" timestamp,
	"data_aniversario" timestamp,
	"etapa" text DEFAULT 'novo' NOT NULL,
	"ultima_movimentacao" timestamp DEFAULT now() NOT NULL,
	"motivo_perda" text,
	"perdido_em" timestamp,
	"observacoes" text,
	"base_legal" text DEFAULT 'art7_V' NOT NULL,
	"expira_em" timestamp,
	"anonimizado_em" timestamp,
	"criado_em" timestamp DEFAULT now() NOT NULL,
	"atualizado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operadoras" (
	"id" serial PRIMARY KEY NOT NULL,
	"corretora_id" integer NOT NULL,
	"nome" text NOT NULL,
	"regiao" text,
	"pme_vidas_min" integer,
	"pme_vidas_max" integer,
	"regra_comissao" text,
	"janela_estorno_meses" integer,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "solicitacoes_titular" (
	"id" serial PRIMARY KEY NOT NULL,
	"corretora_id" integer NOT NULL,
	"lead_id" integer,
	"titular_email" text,
	"titular_telefone" text,
	"tipo" text NOT NULL,
	"status" text DEFAULT 'aberta' NOT NULL,
	"prazo" timestamp,
	"observacao" text,
	"aberta_em" timestamp DEFAULT now() NOT NULL,
	"concluida_em" timestamp
);
--> statement-breakpoint
CREATE TABLE "tabelas_preco" (
	"id" serial PRIMARY KEY NOT NULL,
	"corretora_id" integer NOT NULL,
	"operadora_id" integer,
	"nome" text NOT NULL,
	"modalidade" text,
	"pdf_url" text,
	"vigencia_inicio" timestamp,
	"valida_ate" timestamp,
	"observacoes" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"corretora_id" integer NOT NULL,
	"papel" text DEFAULT 'corretor' NOT NULL,
	"ativo" boolean DEFAULT true,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beneficiarios" ADD CONSTRAINT "beneficiarios_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comissoes" ADD CONSTRAINT "comissoes_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consentimentos" ADD CONSTRAINT "consentimentos_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_beneficiario_id_beneficiarios_id_fk" FOREIGN KEY ("beneficiario_id") REFERENCES "public"."beneficiarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_eventos" ADD CONSTRAINT "lead_eventos_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_eventos" ADD CONSTRAINT "lead_eventos_autor_id_user_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_corretora_id_corretoras_id_fk" FOREIGN KEY ("corretora_id") REFERENCES "public"."corretoras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_corretor_id_user_id_fk" FOREIGN KEY ("corretor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_operadora_id_operadoras_id_fk" FOREIGN KEY ("operadora_id") REFERENCES "public"."operadoras"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operadoras" ADD CONSTRAINT "operadoras_corretora_id_corretoras_id_fk" FOREIGN KEY ("corretora_id") REFERENCES "public"."corretoras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas_preco" ADD CONSTRAINT "tabelas_preco_corretora_id_corretoras_id_fk" FOREIGN KEY ("corretora_id") REFERENCES "public"."corretoras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas_preco" ADD CONSTRAINT "tabelas_preco_operadora_id_operadoras_id_fk" FOREIGN KEY ("operadora_id") REFERENCES "public"."operadoras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "auditoria_criado_idx" ON "auditoria" USING btree ("criado_em");--> statement-breakpoint
CREATE INDEX "auditoria_registro_idx" ON "auditoria" USING btree ("tabela","registro_id");--> statement-breakpoint
CREATE INDEX "beneficiarios_lead_idx" ON "beneficiarios" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "comissoes_lead_idx" ON "comissoes" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "consentimentos_lead_idx" ON "consentimentos" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "documentos_lead_idx" ON "documentos" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "lead_eventos_lead_idx" ON "lead_eventos" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "leads_corretora_idx" ON "leads" USING btree ("corretora_id");--> statement-breakpoint
CREATE INDEX "leads_corretor_idx" ON "leads" USING btree ("corretor_id");--> statement-breakpoint
CREATE INDEX "leads_etapa_idx" ON "leads" USING btree ("corretora_id","etapa");--> statement-breakpoint
CREATE INDEX "leads_telefone_idx" ON "leads" USING btree ("corretora_id","telefone");--> statement-breakpoint
CREATE INDEX "leads_expira_idx" ON "leads" USING btree ("expira_em");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");