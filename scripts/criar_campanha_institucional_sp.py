# -*- coding: utf-8 -*-
"""
criar_campanha_institucional_sp.py
Cria a Campanha Institucional para o Estado de SP na conta ABR Corretora (524-461-9943):
- Cobre as cidades de todas as regiões (São Paulo Capital, ABC, Campinas, Sorocaba, Jundiaí, Indaiatuba, Baixada)
- Grupos: Amil SP Geral, PME & CNPJ Geral, Marca & Corretora ABR
- Palavras-chave validadas de alta conversão
- Anúncios Responsivos com Display Paths
- Sitelinks regionais roteando para /abc/, /campinas/, /sorocaba/, /jundiai/, /indaiatuba/
- Callouts e Snippets Estruturados vinculados
- Status inicial: PAUSED
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException

CUSTOMER_ID = "5244619943"
YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"
CAMPAIGN_NAME = "[ABR] - SAUDE - PESQUISA - INSTITUCIONAL SP"

NEGATIVES = [
    "sac", "ouvidoria", "cancelar", "cancelamento", "2 via", "segunda via", "boleto",
    "fatura", "telefone sac", "reclamacao", "reclame aqui", "trabalhe conosco", "vagas",
    "emprego", "estagio", "gratis", "gratuito", "sus", "app amil", "aplicativo amil",
    "portal amil", "espaco amil", "login", "extrato", "irpf", "imposto de renda",
    "resultado de exame", "guia medico", "portal do beneficiario", "reembolso login"
]

# Grupos, Palavras e Anúncios
AD_GROUPS_DEF = [
    {
        "name": "Grupo Amil SP Geral",
        "url": "https://amilspsaude.com.br/",
        "path1": "Amil",
        "path2": "Tabela2026",
        "keywords": [
            ("plano de saude amil sp", "PHRASE"),
            ("plano de saude amil sp", "EXACT"),
            ("amil saude sp", "PHRASE"),
            ("amil saude sp", "EXACT"),
            ("convenio amil sp", "PHRASE"),
            ("convenio amil sp", "EXACT"),
            ("tabela amil sp", "PHRASE"),
            ("tabela amil 2026 sp", "PHRASE"),
            ("cotacao amil sp", "PHRASE"),
            ("cotacao plano amil sao paulo", "PHRASE"),
            ("planos amil sao paulo", "PHRASE"),
            ("contratar amil sp", "PHRASE"),
            ("preco plano amil sp", "PHRASE"),
            ("convenio medico amil sp", "PHRASE"),
            ("plano amil estado de sao paulo", "PHRASE"),
            ("amil bronze sp mais", "PHRASE"),
            ("amil prata sp", "PHRASE")
        ],
        "headlines": [
            "Amil SP | Tabela 2026",
            "Plano de Saúde Amil SP",
            "Cotação Amil São Paulo",
            "Tabela Amil 2026 Atualizada",
            "Planos Amil Bronze SP Mais",
            "Amil Prata e Ouro em SP",
            "Atendimento no Estado de SP",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Rede de Hospitais de Elite",
            "Hospital Samaritano e Vitória",
            "Redução Total de Carência",
            "Cotação Rápida no WhatsApp",
            "ABR Corretora Autorizada",
            "Simule Seu Plano Online"
        ],
        "descriptions": [
            "Planos de Saúde Amil no Estado de SP. Bronze SP Mais, Prata, Ouro e S750. Simule Online.",
            "Tabela de Valores Amil 2026 para Empresas e Famílias em SP. Economize até 35% no CNPJ.",
            "Cote com a ABR Corretora Autorizada. Atendimento Rápido e Redução de Carências pelo WhatsApp.",
            "Ampla Rede de Hospitais: Samaritano, Anália Franco, Paulistano, Brasil e Madre Theodora."
        ]
    },
    {
        "name": "Grupo PME & CNPJ Geral",
        "url": "https://amilspsaude.com.br/para-empresas/",
        "path1": "Amil",
        "path2": "Empresas",
        "keywords": [
            ("plano de saude empresarial sp", "PHRASE"),
            ("plano de saude empresarial sp", "EXACT"),
            ("convenio medico empresarial sp", "PHRASE"),
            ("amil empresarial sp", "PHRASE"),
            ("amil empresarial sp", "EXACT"),
            ("amil pme sp", "PHRASE"),
            ("plano amil mei sp", "PHRASE"),
            ("cotacao amil cnpj", "PHRASE"),
            ("plano de saude para empresas sp", "PHRASE"),
            ("convenio amil para cnpj", "PHRASE"),
            ("tabela amil empresarial 2026", "PHRASE"),
            ("planos amil a partir de 2 vidas", "PHRASE")
        ],
        "headlines": [
            "Amil Empresarial SP",
            "Plano de Saúde para CNPJ",
            "Amil PME a partir de 2 Vidas",
            "Tabela Empresarial 2026",
            "Economia de até 35% no CNPJ",
            "Planos Amil para MEI em SP",
            "Cotação Empresarial Rápida",
            "Redução Total de Carência",
            "Hospital Samaritano e Vitória",
            "Atendimento no Estado de SP",
            "ABR Corretora de Saúde",
            "Consulte Tabela para Empresas",
            "Melhor Custo-Benefício PME",
            "Simulação Direta no WhatsApp",
            "Contrate com Desconto no CNPJ"
        ],
        "descriptions": [
            "Plano de Saúde Empresarial Amil a partir de 2 Vidas. Economia de até 35% para CNPJ e MEI.",
            "Tabela PME Amil 2026 no Estado de SP. Ampla Rede de Hospitais e Redução de Carências.",
            "Cote o Convênio da sua Empresa com a ABR Corretora. Consultoria Especializada no WhatsApp.",
            "Atendimento Completo para Sócios, Funcionários e Dependentes. Simule sua Tabela Online."
        ]
    },
    {
        "name": "Grupo Marca & Corretora ABR",
        "url": "https://amilspsaude.com.br/",
        "path1": "ABR",
        "path2": "Corretora",
        "keywords": [
            ("abr corretora", "PHRASE"),
            ("abr corretora", "EXACT"),
            ("abr corretora de seguros", "PHRASE"),
            ("abr planos de saude", "PHRASE"),
            ("corretora amil sp", "PHRASE"),
            ("corretora de plano de saude sp", "PHRASE"),
            ("corretor amil sao paulo", "PHRASE"),
            ("cotacao oficial amil sp", "PHRASE"),
            ("consultoria planos de saude sp", "PHRASE")
        ],
        "headlines": [
            "ABR Corretora de Saúde",
            "Corretora Autorizada Amil",
            "Consultoria em Planos de Saúde",
            "Tabela Amil SP Atualizada",
            "Cotação Oficial Amil 2026",
            "Planos PME com até 35% OFF",
            "Especialista em Saúde SP",
            "Atendimento Ágil no WhatsApp",
            "Redução de Carência Amil",
            "Cote com Corretor Autorizado",
            "Hospital Samaritano e Brasil",
            "Melhores Planos de SP",
            "SUSEP 232146144",
            "Simulação Rápida e Sem Custo",
            "Fale com Nossos Consultores"
        ],
        "descriptions": [
            "ABR Corretora de Seguros e Saúde (SUSEP 232146144). Consultoria Especializada Amil em SP.",
            "Cote seu Plano de Saúde com Especialistas. Tabela 2026 com Descontos Exclusivos no CNPJ.",
            "Atendimento Consultivo e Redução de Carência. Fale Agora com a ABR Corretora no WhatsApp.",
            "Simulação Rápida para Empresas e Famílias em Todo o Estado de São Paulo."
        ]
    }
]

def main():
    print("=" * 65)
    print("CRIANDO CAMPANHA INSTITUCIONAL SP NA CONTA 524-461-9943")
    print("=" * 65)

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")
    budget_svc = client.get_service("CampaignBudgetService")
    camp_svc = client.get_service("CampaignService")
    cc_svc = client.get_service("CampaignCriterionService")
    ag_svc = client.get_service("AdGroupService")
    agc_svc = client.get_service("AdGroupCriterionService")
    aga_svc = client.get_service("AdGroupAdService")
    asset_svc = client.get_service("AssetService")
    camp_asset_svc = client.get_service("CampaignAssetService")

    # 1. Obter Geo Targets de todas as regiões cobertas
    print("\n📍 1. Coletando Geo Targets das praças...")
    q_geo = "SELECT campaign_criterion.location.geo_target_constant FROM campaign_criterion WHERE campaign_criterion.type = 'LOCATION' AND campaign_criterion.negative = false"
    geo_set = set()
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_geo):
        geo_set.add(r.campaign_criterion.location.geo_target_constant)
    
    # Adicionar São Paulo Capital e Baixada Santista se não estiverem
    geo_set.add("geoTargetConstants/1001773") # São Paulo (Cidade)
    geo_set.add("geoTargetConstants/1001768") # Santos
    geo_set.add("geoTargetConstants/1001769") # São Vicente
    geo_set.add("geoTargetConstants/1001760") # Praia Grande
    geo_set.add("geoTargetConstants/1001736") # Guarujá
    print(f"  ✅ {len(geo_set)} Localidades mapeadas para a campanha institucional.")

    # 2. Criar Orçamento
    print("\n💰 2. Criando Orçamento da Campanha...")
    b_op = client.get_type("CampaignBudgetOperation")
    b = b_op.create
    b.name = f"Orçamento Institucional SP - {CUSTOMER_ID}"
    b.amount_micros = 400_000_000 # R$ 400/dia
    b.delivery_method = client.enums.BudgetDeliveryMethodEnum.STANDARD
    b.explicitly_shared = False
    b_res = budget_svc.mutate_campaign_budgets(customer_id=CUSTOMER_ID, operations=[b_op])
    budget_resource = b_res.results[0].resource_name
    print(f"  ✅ Orçamento criado: {budget_resource}")

    # 3. Criar Campanha
    print("\n🚀 3. Criando Campanha Institucional...")
    c_op = client.get_type("CampaignOperation")
    c = c_op.create
    c.name = CAMPAIGN_NAME
    c.status = client.enums.CampaignStatusEnum.PAUSED
    c.advertising_channel_type = client.enums.AdvertisingChannelTypeEnum.SEARCH
    c.campaign_budget = budget_resource
    c.maximize_conversions = client.get_type("MaximizeConversions")
    c.network_settings.target_google_search = True
    c.network_settings.target_search_network = False
    c.network_settings.target_content_network = False
    c.network_settings.target_partner_search_network = False
    c.geo_target_type_setting.positive_geo_target_type = client.enums.PositiveGeoTargetTypeEnum.PRESENCE
    c.contains_eu_political_advertising = client.enums.EuPoliticalAdvertisingStatusEnum.DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING

    c_res = camp_svc.mutate_campaigns(customer_id=CUSTOMER_ID, operations=[c_op])
    camp_resource = c_res.results[0].resource_name
    print(f"  ✅ Campanha criada: {camp_resource}")

    # 4. Adicionar Localizações, Idiomas e Negativas
    print("\n🎯 4. Adicionando Geo Targets, Idiomas e Negativas...")
    crit_ops = []
    # Geo Targets
    for geo_res in geo_set:
        op = client.get_type("CampaignCriterionOperation")
        crit = op.create
        crit.campaign = camp_resource
        crit.location.geo_target_constant = geo_res
        crit_ops.append(op)

    # Idiomas (PT e EN)
    for lang_id in ["1014", "1000"]:
        op = client.get_type("CampaignCriterionOperation")
        crit = op.create
        crit.campaign = camp_resource
        crit.language.language_constant = f"languageConstants/{lang_id}"
        crit_ops.append(op)

    # Negativas
    for neg_word in NEGATIVES:
        op = client.get_type("CampaignCriterionOperation")
        crit = op.create
        crit.campaign = camp_resource
        crit.negative = True
        crit.keyword.text = neg_word
        crit.keyword.match_type = client.enums.KeywordMatchTypeEnum.BROAD
        crit_ops.append(op)

    cc_svc.mutate_campaign_criteria(customer_id=CUSTOMER_ID, operations=crit_ops)
    print(f"  ✅ {len(crit_ops)} Critérios vinculados à campanha.")

    # 5. Criar Grupos de Anúncios, Palavras-chave e RSAs
    print("\n📦 5. Criando Grupos, Palavras e Anúncios...")
    for ag_def in AD_GROUPS_DEF:
        # Criar Grupo
        ag_op = client.get_type("AdGroupOperation")
        ag = ag_op.create
        ag.name = ag_def["name"]
        ag.campaign = camp_resource
        ag.status = client.enums.AdGroupStatusEnum.ENABLED
        ag.type_ = client.enums.AdGroupTypeEnum.SEARCH_STANDARD
        ag_res = ag_svc.mutate_ad_groups(customer_id=CUSTOMER_ID, operations=[ag_op])
        ag_resource = ag_res.results[0].resource_name
        print(f"\n  📁 Grupo criado: {ag_def['name']}")

        # Palavras-chave
        kw_ops = []
        for kw_text, mtype in ag_def["keywords"]:
            kw_op = client.get_type("AdGroupCriterionOperation")
            agc = kw_op.create
            agc.ad_group = ag_resource
            agc.status = client.enums.AdGroupCriterionStatusEnum.ENABLED
            agc.keyword.text = kw_text
            agc.keyword.match_type = getattr(client.enums.KeywordMatchTypeEnum, mtype)
            kw_ops.append(kw_op)
        agc_svc.mutate_ad_group_criteria(customer_id=CUSTOMER_ID, operations=kw_ops)
        print(f"    ✅ {len(kw_ops)} Palavras-chave adicionadas.")

        # Anúncio RSA
        ad_op = client.get_type("AdGroupAdOperation")
        aga = ad_op.create
        aga.ad_group = ag_resource
        aga.status = client.enums.AdGroupAdStatusEnum.ENABLED
        aga.ad.final_urls.append(ag_def["url"])
        aga.ad.responsive_search_ad.path1 = ag_def["path1"]
        aga.ad.responsive_search_ad.path2 = ag_def["path2"]

        for h_text in ag_def["headlines"]:
            h_asset = client.get_type("AdTextAsset")
            h_asset.text = h_text[:30]
            aga.ad.responsive_search_ad.headlines.append(h_asset)

        for d_text in ag_def["descriptions"]:
            d_asset = client.get_type("AdTextAsset")
            d_asset.text = d_text[:90]
            aga.ad.responsive_search_ad.descriptions.append(d_asset)

        ad_op.policy_validation_parameter.ignorable_policy_topics.append("CAPITALIZATION")
        ad_op.policy_validation_parameter.ignorable_policy_topics.append("DESTINATION_NOT_WORKING")

        aga_svc.mutate_ad_group_ads(customer_id=CUSTOMER_ID, operations=[ad_op])
        print(f"    ✅ Anúncio RSA criado com caminhos [/{ag_def['path1']}/{ag_def['path2']}].")

    # 6. Criar Sitelinks das Praças Regionais para a Campanha Institucional
    print("\n🔗 6. Criando Sitelinks Regionais e vinculando Assets...")
    inst_sitelinks = [
        ("Grande ABC Paulista", "Planos Amil no Grande ABC", "Santo André, SBC e Região", "https://amilspsaude.com.br/abc/"),
        ("Campinas e Região", "Tabela Amil 2026 Campinas", "Hospital Madre Theodora", "https://amilspsaude.com.br/campinas/"),
        ("Sorocaba e Região", "Planos Amil em Sorocaba", "Hospital Evangélico e Modelo", "https://amilspsaude.com.br/sorocaba/"),
        ("Jundiaí e Região", "Amil Sobam em Jundiaí", "Hospital Pitangueiras", "https://amilspsaude.com.br/jundiai/"),
        ("Indaiatuba e Região", "Planos Amil em Indaiatuba", "Hospital Santa Ignês e HAOC", "https://amilspsaude.com.br/indaiatuba/"),
        ("Planos Para MEI e CNPJ", "Economia de até 35% no CNPJ", "A partir de 2 Vidas", "https://amilspsaude.com.br/para-empresas/"),
        ("Sobre a ABR Corretora", "Corretora Autorizada SUSEP", "Especialista em Saúde SP", "https://amilspsaude.com.br/sobre/"),
        ("Fale no WhatsApp", "Atendimento Especializado", "Tire Suas Dúvidas Agora", "https://amilspsaude.com.br/?sitelink=whatsapp")
    ]

    sl_ops = []
    for text, d1, d2, url in inst_sitelinks:
        op = client.get_type("AssetOperation")
        a = op.create
        a.name = f"[ABR-INST] {text}"
        a.type_ = client.enums.AssetTypeEnum.SITELINK
        a.sitelink_asset.link_text = text[:25]
        a.sitelink_asset.description1 = d1[:35]
        a.sitelink_asset.description2 = d2[:35]
        a.final_urls.append(url)
        sl_ops.append(op)

    sl_res = asset_svc.mutate_assets(customer_id=CUSTOMER_ID, operations=sl_ops)
    sl_resources = [r.resource_name for r in sl_res.results]
    print(f"  ✅ {len(sl_resources)} Sitelinks regionais criados.")

    # Vincular Sitelinks, Callouts e Snippets existentes
    link_ops = []
    for sl_r in sl_resources:
        ca_op = client.get_type("CampaignAssetOperation")
        ca = ca_op.create
        ca.campaign = camp_resource
        ca.asset = sl_r
        ca.field_type = client.enums.AssetFieldTypeEnum.SITELINK
        link_ops.append(ca_op)

    # Buscar Callouts e Snippets existentes na conta
    q_assets = "SELECT asset.resource_name, asset.type FROM asset WHERE asset.type IN ('CALLOUT', 'STRUCTURED_SNIPPET')"
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_assets):
        ft = getattr(client.enums.AssetFieldTypeEnum, r.asset.type_.name)
        ca_op = client.get_type("CampaignAssetOperation")
        ca = ca_op.create
        ca.campaign = camp_resource
        ca.asset = r.asset.resource_name
        ca.field_type = ft
        link_ops.append(ca_op)

    camp_asset_svc.mutate_campaign_assets(customer_id=CUSTOMER_ID, operations=link_ops)
    print(f"  ✅ {len(link_ops)} Assets vinculados à Campanha Institucional!")

    print("\n" + "=" * 65)
    print(f"🎉 Campanha '{CAMPAIGN_NAME}' Criada com Sucesso!")
    print("=" * 65)

if __name__ == "__main__":
    main()
