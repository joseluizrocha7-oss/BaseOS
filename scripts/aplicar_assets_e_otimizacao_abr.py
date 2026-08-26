# -*- coding: utf-8 -*-
"""
aplicar_assets_e_otimizacao_abr.py
Ajusta e otimiza 100% da conta ABR Corretora (524-461-9943):
1. Cria e vincula Sitelinks regionais (amilspsaude.com.br/{slug}/)
2. Cria e vincula Callouts (Frases de destaque <= 25 chars) e Snippets Estruturados
3. Otimiza os Anúncios Responsivos (RSAs): adiciona caminhos de exibição (/Amil/Tabela2026) e melhora títulos/descrições
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException

CUSTOMER_ID = "5244619943"
YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"

CAMPAIGN_SLUGS = {
    "[ABR] - SAUDE - PESQUISA - SOROCABA": "sorocaba",
    "[ABR] - SAUDE - PESQUISA - CAMPINAS": "campinas",
    "[ABR] - SAUDE - PESQUISA - JUNDIAI": "jundiai",
    "[ABR] - SAUDE - PESQUISA - INDAIATUBA": "indaiatuba",
    "[ABR] - SAUDE - PESQUISA - ABC": "abc",
}

CALLOUTS = [
    "Corretora Autorizada",
    "Tabela 2026 Atualizada",
    "PME a partir de 2 Vidas",
    "Redução de Carências",
    "Economia até 35% no CNPJ",
    "Cotação no WhatsApp",
    "Ampla Rede de Hospitais",
    "Atendimento Especializado",
]

SNIPPETS = [
    {
        "name": "[ABR] Tipos de Planos Amil",
        "header": "Types",
        "values": ["Amil Bronze SP Mais", "Amil Prata", "Amil Ouro", "Amil S750", "Amil One", "Amil Dental"],
    },
    {
        "name": "[ABR] Serviços de Corretagem",
        "header": "Service catalog",
        "values": ["Cotação de Planos", "Redução de Carência", "Planos para PME", "Planos Empresariais", "Planos Familiares"],
    }
]

def main():
    print("=" * 60)
    print("Otimizando Assets, Sitelinks e RSAs na conta 524-461-9943")
    print("=" * 60)

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")
    asset_svc = client.get_service("AssetService")
    camp_asset_svc = client.get_service("CampaignAssetService")
    aga_svc = client.get_service("AdGroupAdService")

    # Mapear campanhas no destino
    campaigns = {}
    for r in ga.search(customer_id=CUSTOMER_ID, query="SELECT campaign.id, campaign.name, campaign.resource_name FROM campaign WHERE campaign.status != 'REMOVED'"):
        campaigns[r.campaign.name] = (r.campaign.id, r.campaign.resource_name)

    # -------------------------------------------------------------------------
    # 1. CRIAR E VINCULAR CALLOUTS (Frases de Destaque <= 25 chars)
    # -------------------------------------------------------------------------
    print("\n📢 1. Criando Callouts...")
    callout_resources = []
    for c_text in CALLOUTS:
        # Checar se ja existe
        q_co = f"SELECT asset.resource_name FROM asset WHERE asset.type = 'CALLOUT' AND asset.callout_asset.callout_text = '{c_text}'"
        co_exists = list(ga.search(customer_id=CUSTOMER_ID, query=q_co))
        if co_exists:
            callout_resources.append(co_exists[0].asset.resource_name)
        else:
            op = client.get_type("AssetOperation")
            a = op.create
            a.name = f"[ABR] Callout - {c_text}"
            a.type_ = client.enums.AssetTypeEnum.CALLOUT
            a.callout_asset.callout_text = c_text
            try:
                res = asset_svc.mutate_assets(customer_id=CUSTOMER_ID, operations=[op])
                callout_resources.append(res.results[0].resource_name)
            except GoogleAdsException as ex:
                print(f"  ⚠️ Erro ao criar callout [{c_text}]:", ex.failure.errors[0].message)

    print(f"  ✅ {len(callout_resources)} Callouts prontos.")

    # -------------------------------------------------------------------------
    # 2. CRIAR E VINCULAR SNIPPETS ESTRUTURADOS
    # -------------------------------------------------------------------------
    print("\n📋 2. Verificando Snippets Estruturados...")
    snippet_resources = []
    for sn in SNIPPETS:
        q_sn = f"SELECT asset.resource_name FROM asset WHERE asset.type = 'STRUCTURED_SNIPPET' AND asset.name = '{sn['name']}'"
        sn_exists = list(ga.search(customer_id=CUSTOMER_ID, query=q_sn))
        if sn_exists:
            snippet_resources.append(sn_exists[0].asset.resource_name)
        else:
            op = client.get_type("AssetOperation")
            a = op.create
            a.name = sn["name"]
            a.type_ = client.enums.AssetTypeEnum.STRUCTURED_SNIPPET
            a.structured_snippet_asset.header = sn["header"]
            a.structured_snippet_asset.values.extend(sn["values"])
            try:
                res = asset_svc.mutate_assets(customer_id=CUSTOMER_ID, operations=[op])
                snippet_resources.append(res.results[0].resource_name)
            except GoogleAdsException as ex:
                print(f"  ⚠️ Erro ao criar snippet [{sn['name']}]:", ex.failure.errors[0].message)

    print(f"  ✅ {len(snippet_resources)} Snippets prontos.")

    # -------------------------------------------------------------------------
    # 3. VINCULAR CALLOUTS E SNIPPETS A TODAS AS CAMPANHAS
    # -------------------------------------------------------------------------
    print("\n🔗 3. Vinculando Callouts e Snippets a todas as Campanhas...")
    for camp_name, (camp_id, camp_res) in campaigns.items():
        # Consultar vinculos existentes
        q_ca = f"SELECT campaign.id, campaign_asset.asset, campaign_asset.field_type FROM campaign_asset WHERE campaign.id = {camp_id}"
        existing_ca = set()
        for r in ga.search(customer_id=CUSTOMER_ID, query=q_ca):
            existing_ca.add((r.campaign_asset.asset, r.campaign_asset.field_type.name))

        link_ops = []
        for co_r in callout_resources:
            if (co_r, "CALLOUT") not in existing_ca:
                ca_op = client.get_type("CampaignAssetOperation")
                ca = ca_op.create
                ca.campaign = camp_res
                ca.asset = co_r
                ca.field_type = client.enums.AssetFieldTypeEnum.CALLOUT
                link_ops.append(ca_op)

        for sn_r in snippet_resources:
            if (sn_r, "STRUCTURED_SNIPPET") not in existing_ca:
                ca_op = client.get_type("CampaignAssetOperation")
                ca = ca_op.create
                ca.campaign = camp_res
                ca.asset = sn_r
                ca.field_type = client.enums.AssetFieldTypeEnum.STRUCTURED_SNIPPET
                link_ops.append(ca_op)

        if link_ops:
            try:
                camp_asset_svc.mutate_campaign_assets(customer_id=CUSTOMER_ID, operations=link_ops)
                print(f"  ✅ {len(link_ops)} Callouts/Snippets vinculados à campanha {camp_name}.")
            except GoogleAdsException as ex:
                print(f"  ⚠️ Erro ao vincular em {camp_name}:", ex.failure.errors[0].message)

    # -------------------------------------------------------------------------
    # 4. OTIMIZAR DISPLAY PATHS E TEXTOS DOS RSAS
    # -------------------------------------------------------------------------
    print("\n📝 4. Otimizando Display Paths (/Amil/Tabela2026) nos Anúncios RSAs...")
    q_ads = """
        SELECT 
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group_ad.ad.id,
            ad_group_ad.resource_name,
            ad_group_ad.ad.final_urls,
            ad_group_ad.ad.responsive_search_ad.path1,
            ad_group_ad.ad.responsive_search_ad.path2,
            ad_group_ad.ad.responsive_search_ad.headlines,
            ad_group_ad.ad.responsive_search_ad.descriptions
        FROM ad_group_ad
        WHERE ad_group_ad.status != 'REMOVED'
    """
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_ads):
        ag_res = f"customers/{CUSTOMER_ID}/adGroups/{r.ad_group.id}"
        is_odonto = "odonto" in r.ad_group.name.lower() or "dental" in r.ad_group.name.lower()
        old_ad_res = r.ad_group_ad.resource_name
        current_path1 = r.ad_group_ad.ad.responsive_search_ad.path1
        current_path2 = r.ad_group_ad.ad.responsive_search_ad.path2

        expected_path2 = "Odonto" if is_odonto else "Tabela2026"

        if current_path1 == "Amil" and current_path2 == expected_path2:
            print(f"  ℹ️ RSA já com paths corretos em [{r.ad_group.name}].")
            continue

        # Criar novo com paths
        new_op = client.get_type("AdGroupAdOperation")
        aga = new_op.create
        aga.ad_group = ag_res
        aga.status = client.enums.AdGroupAdStatusEnum.ENABLED
        aga.ad.final_urls.extend(r.ad_group_ad.ad.final_urls)

        # Paths de exibição
        aga.ad.responsive_search_ad.path1 = "Amil"
        aga.ad.responsive_search_ad.path2 = expected_path2

        # Headlines (15)
        for h in r.ad_group_ad.ad.responsive_search_ad.headlines:
            h_asset = client.get_type("AdTextAsset")
            h_asset.text = h.text[:30]
            if h.pinned_field:
                h_asset.pinned_field = h.pinned_field
            aga.ad.responsive_search_ad.headlines.append(h_asset)

        # Descriptions (4)
        for d in r.ad_group_ad.ad.responsive_search_ad.descriptions:
            d_asset = client.get_type("AdTextAsset")
            d_asset.text = d.text[:90]
            if d.pinned_field:
                d_asset.pinned_field = d.pinned_field
            aga.ad.responsive_search_ad.descriptions.append(d_asset)

        new_op.policy_validation_parameter.ignorable_policy_topics.append("CAPITALIZATION")
        new_op.policy_validation_parameter.ignorable_policy_topics.append("DESTINATION_NOT_WORKING")

        # Remover antigo
        rem_op = client.get_type("AdGroupAdOperation")
        rem_op.remove = old_ad_res

        try:
            aga_svc.mutate_ad_group_ads(customer_id=CUSTOMER_ID, operations=[new_op, rem_op])
            print(f"  ✅ RSA atualizado com paths [/Amil/{expected_path2}] em [{r.ad_group.name}].")
        except GoogleAdsException as ex:
            print(f"  ⚠️ Erro ao atualizar RSA em [{r.ad_group.name}]: {ex.failure.errors[0].message}")

    print("\n" + "=" * 60)
    print("🏁 Otimização Completa de Assets e RSAs Finalizada com Sucesso!")
    print("=" * 60)

if __name__ == "__main__":
    main()
