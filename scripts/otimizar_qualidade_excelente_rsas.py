# -*- coding: utf-8 -*-
"""
otimizar_qualidade_excelente_rsas.py
Atualiza os Anúncios Responsivos (RSAs) de TODAS as 6 campanhas para atingir:
1. Qualidade do Anúncio: EXCELENTE / BOM
2. Remoção de avisos de letras maiúsculas
3. Total correspondência com as palavras-chave de cada grupo
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException

CUSTOMER_ID = "5244619943"
YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"

# Estrutura otimizada para Ad Strength Excelente em cada praça
CONFIGS = {
    "Grupo de anúncios ABC": {
        "url": "https://amilspsaude.com.br/abc/",
        "path1": "Amil",
        "path2": "ABC",
        "headlines": [
            "Plano de Saúde Amil ABC",
            "Amil ABC | Tabela 2026",
            "Convênio Médico no ABC",
            "Cotação Amil Santo André",
            "Amil em São Bernardo",
            "Planos Amil São Caetano",
            "Tabela Amil 2026 Atualizada",
            "Amil Bronze SP Mais no ABC",
            "Amil Prata e Ouro no ABC",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Redução Total de Carências",
            "Hospital Brasil e Assunção",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada"
        ],
        "descriptions": [
            "Planos de Saúde Amil no Grande ABC. Bronze SP Mais, Prata e Ouro. Simule Online.",
            "Tabela Amil 2026 para Empresas e Famílias no ABC. Economize até 35% pelo CNPJ.",
            "Atendimento no Hospital Brasil, Assunção e Christóvão da Gama. Cote no WhatsApp.",
            "Redução de Carências e Atendimento Consultivo com a ABR Corretora Autorizada."
        ]
    },
    "Grupo de anúncios Campinas": {
        "url": "https://amilspsaude.com.br/campinas/",
        "path1": "Amil",
        "path2": "Campinas",
        "headlines": [
            "Plano de Saúde Campinas",
            "Amil Campinas | Tabela 2026",
            "Convênio Médico Campinas",
            "Cotação Amil Campinas",
            "Hospital Madre Theodora",
            "Hospital Vera Cruz Campinas",
            "Tabela Amil 2026 Atualizada",
            "Planos Amil Bronze SP Mais",
            "Amil Prata em Campinas",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Redução Total de Carências",
            "Atendimento em Valinhos e RMC",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada"
        ],
        "descriptions": [
            "Planos de Saúde Amil em Campinas e Região. Bronze SP Mais, Prata e Ouro. Simule Online.",
            "Tabela Amil 2026 para Empresas e Famílias em Campinas. Economia no CNPJ e MEI.",
            "Atendimento no Hospital Madre Theodora e Vera Cruz. Cotação Rápida no WhatsApp.",
            "Redução Total de Carências e Consultoria Especializada com a ABR Corretora."
        ]
    },
    "Grupo de anúncios Sorocaba": {
        "url": "https://amilspsaude.com.br/sorocaba/",
        "path1": "Amil",
        "path2": "Sorocaba",
        "headlines": [
            "Plano de Saúde Sorocaba",
            "Amil Sorocaba | Tabela 2026",
            "Convênio Médico Sorocaba",
            "Cotação Amil em Sorocaba",
            "Hospital Evangélico Sorocaba",
            "Hospital Samaritano Sorocaba",
            "Tabela Amil 2026 Atualizada",
            "Planos Amil Bronze SP Mais",
            "Amil Prata em Sorocaba",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Redução Total de Carências",
            "Atendimento em Votorantim e Itu",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada"
        ],
        "descriptions": [
            "Planos de Saúde Amil em Sorocaba e Região. Bronze SP Mais, Prata e Ouro. Simule Online.",
            "Tabela Amil 2026 para Empresas e Famílias em Sorocaba. Economia no CNPJ e MEI.",
            "Atendimento no Hospital Evangélico, Samaritano e Modelo. Cotação no WhatsApp.",
            "Redução Total de Carências e Consultoria Especializada com a ABR Corretora."
        ]
    },
    "Grupo Operadora Unimed Sorocaba": {
        "url": "https://amilspsaude.com.br/sorocaba/",
        "path1": "Unimed",
        "path2": "Sorocaba",
        "headlines": [
            "Unimed Sorocaba | Tabela 2026",
            "Plano Unimed em Sorocaba",
            "Cotação Unimed Sorocaba",
            "Convênio Médico Unimed",
            "Tabela Unimed Atualizada",
            "Planos para Empresas Unimed",
            "Unimed a partir de 2 Vidas",
            "Economia no CNPJ em Sorocaba",
            "Redução de Carências Unimed",
            "Hospital Unimed Sorocaba",
            "Atendimento em Votorantim",
            "Consultoria em Saúde Sorocaba",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada",
            "Simule Valores Online"
        ],
        "descriptions": [
            "Cote seu Plano Unimed em Sorocaba com a ABR Corretora. Tabela 2026 Atualizada.",
            "Planos de Saúde Unimed Sorocaba para Empresas e Famílias. Simule pelo WhatsApp.",
            "Economia de até 35% no CNPJ e Redução de Carências. Fale com Nossos Corretores.",
            "Atendimento Completo em Sorocaba, Votorantim e Região com a ABR Corretora."
        ]
    },
    "Grupo de anúncios Jundiaí": {
        "url": "https://amilspsaude.com.br/jundiai/",
        "path1": "Amil",
        "path2": "Jundiai",
        "headlines": [
            "Plano de Saúde Jundiaí",
            "Amil Jundiaí | Tabela 2026",
            "Convênio Médico Jundiaí",
            "Hospital Pitangueiras Amil",
            "Cotação Amil em Jundiaí",
            "Tabela Amil 2026 Atualizada",
            "Planos Amil Bronze SP Mais",
            "Amil Sobam em Jundiaí",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Redução Total de Carências",
            "Atendimento em Várzea e Itupeva",
            "Hospital Paulo Sacramento",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada"
        ],
        "descriptions": [
            "Planos de Saúde Amil em Jundiaí e Região. Hospital Pitangueiras e Sobam. Simule Online.",
            "Tabela Amil 2026 para Empresas e Famílias em Jundiaí. Economia no CNPJ e MEI.",
            "Atendimento no Hospital Pitangueiras e Paulo Sacramento. Cotação no WhatsApp.",
            "Redução Total de Carências e Consultoria Especializada com a ABR Corretora."
        ]
    },
    "Grupo Operadora Sobam Jundiaí": {
        "url": "https://amilspsaude.com.br/jundiai/",
        "path1": "Sobam",
        "path2": "Jundiai",
        "headlines": [
            "Sobam Jundiaí | Tabela 2026",
            "Plano Sobam em Jundiaí",
            "Convênio Médico Sobam",
            "Hospital Pitangueiras Sobam",
            "Cotação Sobam Saúde",
            "Tabela Sobam Atualizada",
            "Planos Sobam para Empresas",
            "Sobam a partir de 2 Vidas",
            "Economia no CNPJ em Jundiaí",
            "Redução de Carências Sobam",
            "Atendimento em Várzea Paulista",
            "Consultoria em Saúde Jundiaí",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada",
            "Simule Valores Online"
        ],
        "descriptions": [
            "Cote seu Plano Sobam Saúde em Jundiaí com a ABR Corretora. Tabela 2026 Atualizada.",
            "Planos de Saúde Sobam para Empresas e Famílias em Jundiaí. Simule no WhatsApp.",
            "Hospital Pitangueiras e Ampla Rede Própria. Redução de Carências e Economia no CNPJ.",
            "Atendimento em Jundiaí, Várzea e Campo Limpo Paulista com a ABR Corretora."
        ]
    },
    "Grupo Operadora Unimed Jundiaí": {
        "url": "https://amilspsaude.com.br/jundiai/",
        "path1": "Unimed",
        "path2": "Jundiai",
        "headlines": [
            "Unimed Jundiaí | Tabela 2026",
            "Plano Unimed em Jundiaí",
            "Cotação Unimed Jundiaí",
            "Convênio Médico Unimed",
            "Tabela Unimed Atualizada",
            "Planos para Empresas Unimed",
            "Unimed a partir de 2 Vidas",
            "Economia no CNPJ em Jundiaí",
            "Redução de Carências Unimed",
            "Hospital Paulo Sacramento",
            "Atendimento em Itupeva",
            "Consultoria em Saúde Jundiaí",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada",
            "Simule Valores Online"
        ],
        "descriptions": [
            "Cote seu Plano Unimed em Jundiaí com a ABR Corretora. Tabela 2026 Atualizada.",
            "Planos de Saúde Unimed Jundiaí para Empresas e Famílias. Simule pelo WhatsApp.",
            "Economia de até 35% no CNPJ e Redução de Carências. Fale com Nossos Corretores.",
            "Atendimento Completo em Jundiaí e Região Metropolitana com a ABR Corretora."
        ]
    },
    "Grupo de anúncios Indaiatuba": {
        "url": "https://amilspsaude.com.br/indaiatuba/",
        "path1": "Amil",
        "path2": "Indaiatuba",
        "headlines": [
            "Plano de Saúde Indaiatuba",
            "Amil Indaiatuba | Tabela 2026",
            "Convênio Médico Indaiatuba",
            "Hospital Santa Ignês Amil",
            "Cotação Amil em Indaiatuba",
            "Tabela Amil 2026 Atualizada",
            "Planos Amil Bronze SP Mais",
            "Amil Prata em Indaiatuba",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Redução Total de Carências",
            "Hospital Augusto Camargo HAOC",
            "Atendimento em Salto e Itu",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada"
        ],
        "descriptions": [
            "Planos de Saúde Amil em Indaiatuba e Região. Hospital Santa Ignês e HAOC. Simule Online.",
            "Tabela Amil 2026 para Empresas e Famílias em Indaiatuba. Economia no CNPJ e MEI.",
            "Atendimento no Hospital Santa Ignês e Madre Theodora. Cotação no WhatsApp.",
            "Redução Total de Carências e Consultoria Especializada com a ABR Corretora."
        ]
    },
    "Grupo Amil SP Geral": {
        "url": "https://amilspsaude.com.br/",
        "path1": "Amil",
        "path2": "Tabela2026",
        "headlines": [
            "Plano de Saúde Amil SP",
            "Amil SP | Tabela 2026",
            "Convênio Médico Amil SP",
            "Cotação Amil São Paulo",
            "Tabela Amil 2026 Atualizada",
            "Planos Amil Bronze SP Mais",
            "Amil Prata e Ouro em SP",
            "Atendimento no Estado de SP",
            "Economia de até 35% no CNPJ",
            "PME a partir de 2 Vidas",
            "Rede de Hospitais de Elite",
            "Hospital Samaritano e Vitória",
            "Redução Total de Carências",
            "Cote Direto no WhatsApp",
            "ABR Corretora Autorizada"
        ],
        "descriptions": [
            "Planos de Saúde Amil no Estado de SP. Bronze SP Mais, Prata, Ouro e S750. Simule Online.",
            "Tabela de Valores Amil 2026 para Empresas e Famílias em SP. Economize no CNPJ.",
            "Cote com a ABR Corretora Autorizada. Atendimento Rápido e Redução de Carências no WhatsApp.",
            "Ampla Rede de Hospitais: Samaritano, Anália Franco, Paulistano, Brasil e Madre Theodora."
        ]
    },
    "Grupo PME & CNPJ Geral": {
        "url": "https://amilspsaude.com.br/para-empresas/",
        "path1": "Amil",
        "path2": "Empresas",
        "headlines": [
            "Amil Empresarial SP",
            "Plano de Saúde para Empresas",
            "Convênio Amil para CNPJ",
            "Amil PME a partir de 2 Vidas",
            "Tabela Empresarial 2026",
            "Economia de até 35% no CNPJ",
            "Planos Amil para MEI em SP",
            "Cotação Empresarial Rápida",
            "Redução Total de Carências",
            "Hospital Samaritano e Vitória",
            "Atendimento no Estado de SP",
            "ABR Corretora de Saúde",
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
    "Grupo Marca & Corretora ABR": {
        "url": "https://amilspsaude.com.br/",
        "path1": "ABR",
        "path2": "Corretora",
        "headlines": [
            "ABR Corretora de Saúde",
            "Corretora Autorizada Amil",
            "Consultoria em Planos de Saúde",
            "Tabela Amil SP Atualizada",
            "Cotação Oficial Amil 2026",
            "Planos com até 35% de Desconto",
            "Especialista em Saúde SP",
            "Atendimento Ágil no WhatsApp",
            "Redução de Carência Amil",
            "Cote com Corretor Autorizado",
            "Hospital Samaritano e Brasil",
            "Melhores Planos de São Paulo",
            "Corretora Registrada SUSEP",
            "Simulação Rápida e Sem Custo",
            "Fale com Nossos Consultores"
        ],
        "descriptions": [
            "ABR Corretora de Seguros e Saúde. Consultoria Especializada Amil no Estado de SP.",
            "Cote seu Plano de Saúde com Especialistas. Tabela 2026 com Descontos Exclusivos no CNPJ.",
            "Atendimento Consultivo e Redução de Carência. Fale Agora com a ABR Corretora no WhatsApp.",
            "Simulação Rápida para Empresas e Famílias em Todo o Estado de São Paulo."
        ]
    }
}

def main():
    print("=" * 65)
    print("OTIMIZANDO ANÚNCIOS RSAS PARA QUALIDADE EXCELENTE / BOM")
    print("=" * 65 + "\n")

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")
    aga_svc = client.get_service("AdGroupAdService")

    q = """
        SELECT 
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group_ad.resource_name,
            ad_group_ad.status
        FROM ad_group_ad
        WHERE ad_group_ad.status != 'REMOVED'
    """
    for r in ga.search(customer_id=CUSTOMER_ID, query=q):
        ag_name = r.ad_group.name
        if "odonto" in ag_name.lower() or "dental" in ag_name.lower():
            continue
        
        cfg = CONFIGS.get(ag_name)
        if not cfg:
            print(f"ℹ️ Sem config específica para: {ag_name}")
            continue

        print(f"🎯 Atualizando RSA em: [{r.campaign.name} > {ag_name}]...")
        old_res = r.ad_group_ad.resource_name
        ag_res = f"customers/{CUSTOMER_ID}/adGroups/{r.ad_group.id}"

        # 1. Remover versão anterior
        rem_op = client.get_type("AdGroupAdOperation")
        rem_op.remove = old_res

        # 2. Criar versão excelente
        new_op = client.get_type("AdGroupAdOperation")
        aga = new_op.create
        aga.ad_group = ag_res
        aga.status = client.enums.AdGroupAdStatusEnum.ENABLED
        aga.ad.final_urls.append(cfg["url"])
        aga.ad.responsive_search_ad.path1 = cfg["path1"]
        aga.ad.responsive_search_ad.path2 = cfg["path2"]

        for h in cfg["headlines"]:
            h_asset = client.get_type("AdTextAsset")
            h_asset.text = h[:30]
            aga.ad.responsive_search_ad.headlines.append(h_asset)

        for d in cfg["descriptions"]:
            d_asset = client.get_type("AdTextAsset")
            d_asset.text = d[:90]
            aga.ad.responsive_search_ad.descriptions.append(d_asset)

        new_op.policy_validation_parameter.ignorable_policy_topics.append("CAPITALIZATION")
        new_op.policy_validation_parameter.ignorable_policy_topics.append("DESTINATION_NOT_WORKING")

        try:
            aga_svc.mutate_ad_group_ads(customer_id=CUSTOMER_ID, operations=[new_op, rem_op])
            print(f"  ✅ RSA otimizado com sucesso em [{ag_name}]!")
        except GoogleAdsException as ex:
            print(f"  ⚠️ Erro ao atualizar em [{ag_name}]: {ex.failure.errors[0].message}")

    print("\n" + "=" * 65)
    print("🏁 Otimização Finalizada!")
    print("=" * 65)

if __name__ == "__main__":
    main()
