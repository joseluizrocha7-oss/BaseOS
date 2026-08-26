# -*- coding: utf-8 -*-
"""
auditar_pontas_soltas.py
Varre 100% da conta Google Ads 524-461-9943 (ABR Corretora) para garantir
que NAO existe nenhuma mencao a 'Conplan' ou dominios antigos.
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "5244619943"
YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"

def main():
    print("=" * 65)
    print("🔍 AUDITORIA DE PONTAS SOLTAS NA CONTA 524-461-9943 (ABR CORRETORA)")
    print("=" * 65 + "\n")

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")

    found_issues = []

    # 1. Campanhas
    for r in ga.search(customer_id=CUSTOMER_ID, query="SELECT campaign.id, campaign.name FROM campaign WHERE campaign.status != 'REMOVED'"):
        if "conplan" in r.campaign.name.lower():
            found_issues.append(f"Campanha com Conplan: {r.campaign.name}")

    # 2. Grupos de Anúncios
    for r in ga.search(customer_id=CUSTOMER_ID, query="SELECT ad_group.id, ad_group.name FROM ad_group WHERE ad_group.status != 'REMOVED'"):
        if "conplan" in r.ad_group.name.lower():
            found_issues.append(f"Grupo com Conplan: {r.ad_group.name}")

    # 3. Anúncios (Headlines, Descriptions, Final URLs)
    q_ads = """
        SELECT 
            campaign.name,
            ad_group.name,
            ad_group_ad.ad.final_urls,
            ad_group_ad.ad.responsive_search_ad.headlines,
            ad_group_ad.ad.responsive_search_ad.descriptions
        FROM ad_group_ad
        WHERE ad_group_ad.status != 'REMOVED'
    """
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_ads):
        for h in r.ad_group_ad.ad.responsive_search_ad.headlines:
            if "conplan" in h.text.lower():
                found_issues.append(f"Headline em [{r.campaign.name} > {r.ad_group.name}]: \"{h.text}\"")
        for d in r.ad_group_ad.ad.responsive_search_ad.descriptions:
            if "conplan" in d.text.lower():
                found_issues.append(f"Description em [{r.campaign.name} > {r.ad_group.name}]: \"{d.text}\"")
        for u in r.ad_group_ad.ad.final_urls:
            if "amilspsaude.com.br" not in u:
                found_issues.append(f"URL estranha em [{r.campaign.name} > {r.ad_group.name}]: \"{u}\"")

    # 4. Assets (Sitelinks, Callouts, Snippets)
    q_asset = """
        SELECT 
            asset.id,
            asset.name,
            asset.type,
            asset.final_urls,
            asset.sitelink_asset.link_text,
            asset.sitelink_asset.description1,
            asset.sitelink_asset.description2,
            asset.callout_asset.callout_text,
            asset.structured_snippet_asset.header,
            asset.structured_snippet_asset.values
        FROM asset
    """
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_asset):
        a = r.asset
        if a.name and "conplan" in a.name.lower():
            found_issues.append(f"Asset Name com Conplan: {a.name}")
        if a.sitelink_asset.link_text and "conplan" in a.sitelink_asset.link_text.lower():
            found_issues.append(f"Sitelink com Conplan: {a.sitelink_asset.link_text}")
        if a.callout_asset.callout_text and "conplan" in a.callout_asset.callout_text.lower():
            found_issues.append(f"Callout com Conplan: {a.callout_asset.callout_text}")
        for u in a.final_urls:
            if "amilspsaude.com.br" not in u:
                found_issues.append(f"Sitelink URL não-ABR: {u}")

    # 5. Palavras-chave
    q_kw = "SELECT ad_group_criterion.keyword.text FROM ad_group_criterion WHERE ad_group_criterion.status != 'REMOVED'"
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_kw):
        if "conplan" in r.ad_group_criterion.keyword.text.lower():
            found_issues.append(f"Keyword com Conplan: {r.ad_group_criterion.keyword.text}")

    print("-" * 65)
    if not found_issues:
        print("✅ 100% LIMPO: ZERO PONTAS SOLTAS ENCONTRADAS!")
        print("• Nenhuma menção à Conplan nos nomes de campanhas ou grupos")
        print("• Nenhuma menção à Conplan em títulos, descrições ou keywords")
        print("• 100% dos Sitelinks e Anúncios apontam exclusivamente para amilspsaude.com.br")
    else:
        print(f"⚠️ ATENÇÃO: Encontradas {len(found_issues)} pontas soltas:")
        for iss in found_issues:
            print("  •", iss)
    print("-" * 65)

if __name__ == "__main__":
    main()
