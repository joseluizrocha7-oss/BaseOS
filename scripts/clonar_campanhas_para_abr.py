# -*- coding: utf-8 -*-
"""
clonar_campanhas_para_abr.py
Clona as 5 campanhas de praca (Sorocaba, Campinas, Jundiai, Indaiatuba, ABC)
da conta Conplan (675-740-0323) para a conta ABR Corretora (524-461-9943).
"""
import io
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException

SRC_CUSTOMER_ID = "6757400323"
DST_CUSTOMER_ID = "5244619943"

YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"

CAMPAIGN_MAP = {
    24027170769: {
        "slug": "sorocaba",
        "city": "Sorocaba",
        "dst_name": "[ABR] - SAUDE - PESQUISA - SOROCABA",
        "budget_micros": 400_000_000,
    },
    24032412149: {
        "slug": "campinas",
        "city": "Campinas",
        "dst_name": "[ABR] - SAUDE - PESQUISA - CAMPINAS",
        "budget_micros": 400_000_000,
    },
    24032408363: {
        "slug": "jundiai",
        "city": "Jundiaí",
        "dst_name": "[ABR] - SAUDE - PESQUISA - JUNDIAI",
        "budget_micros": 400_000_000,
    },
    24036868543: {
        "slug": "indaiatuba",
        "city": "Indaiatuba",
        "dst_name": "[ABR] - SAUDE - PESQUISA - INDAIATUBA",
        "budget_micros": 400_000_000,
    },
    24036869941: {
        "slug": "abc",
        "city": "ABC",
        "dst_name": "[ABR] - SAUDE - PESQUISA - ABC",
        "budget_micros": 400_000_000,
    },
}

def adapt_text(text):
    """Substitui mencoes a Conplan por ABR Corretora ou Corretora Especialista mantendo limites."""
    if not text:
        return text
    res = text.replace("na Conplan", "na ABR Corretora")
    res = res.replace("pela Conplan", "pela ABR Corretora")
    res = res.replace("com a Conplan", "com a ABR Corretora")
    res = res.replace("Conplan", "ABR Corretora")
    if len(text) <= 30 and len(res) > 30:
        res = text.replace("na Conplan", "na Corretora")
        res = res.replace("Conplan", "Corretora")
    return res

def adapt_url(url, slug, is_odonto=False):
    """Mapeia a URL para o novo dominio amilspsaude.com.br."""
    base = f"https://amilspsaude.com.br/{slug}/"
    if is_odonto or "#dental" in url or "#planos" in url:
        return f"{base}#dental"
    return base

def main():
    print("=" * 60)
    print("Iniciando Clonagem para ABR Corretora (524-461-9943)")
    print("=" * 60)

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")
    budget_svc = client.get_service("CampaignBudgetService")
    campaign_svc = client.get_service("CampaignService")
    camp_crit_svc = client.get_service("CampaignCriterionService")
    ag_svc = client.get_service("AdGroupService")
    agc_svc = client.get_service("AdGroupCriterionService")
    aga_svc = client.get_service("AdGroupAdService")

    # 1. Verificar campanhas já existentes no destino
    dst_existing_camps = {}
    for row in ga.search(customer_id=DST_CUSTOMER_ID, query="SELECT campaign.id, campaign.name, campaign.resource_name FROM campaign WHERE campaign.status != 'REMOVED'"):
        dst_existing_camps[row.campaign.name] = (row.campaign.id, row.campaign.resource_name)

    for src_camp_id, info in CAMPAIGN_MAP.items():
        dst_name = info["dst_name"]
        slug = info["slug"]
        city = info["city"]
        print(f"\n🚀 Processando [{city}] -> {dst_name}...")

        # -----------------------------------------------------------
        # A. Criar Campanha e Orçamento no Destino
        # -----------------------------------------------------------
        if dst_name in dst_existing_camps:
            dst_camp_id, dst_camp_res = dst_existing_camps[dst_name]
            print(f"  ℹ️ Campanha já existe: {dst_name} (ID: {dst_camp_id})")
        else:
            # 1. Criar Budget
            b_op = client.get_type("CampaignBudgetOperation")
            b = b_op.create
            b.name = f"{dst_name} - Orçamento"
            b.amount_micros = info["budget_micros"]
            b.delivery_method = client.enums.BudgetDeliveryMethodEnum.STANDARD
            b.explicitly_shared = False
            b_res = budget_svc.mutate_campaign_budgets(customer_id=DST_CUSTOMER_ID, operations=[b_op]).results[0].resource_name

            # 2. Criar Campanha PAUSADA
            c_op = client.get_type("CampaignOperation")
            camp = c_op.create
            camp.name = dst_name
            camp.status = client.enums.CampaignStatusEnum.PAUSED
            camp.advertising_channel_type = client.enums.AdvertisingChannelTypeEnum.SEARCH
            camp.campaign_budget = b_res
            camp.maximize_conversions = client.get_type("MaximizeConversions")
            camp.network_settings.target_google_search = True
            camp.network_settings.target_search_network = False
            camp.network_settings.target_content_network = False
            camp.network_settings.target_partner_search_network = False
            camp.geo_target_type_setting.positive_geo_target_type = client.enums.PositiveGeoTargetTypeEnum.PRESENCE
            camp.contains_eu_political_advertising = client.enums.EuPoliticalAdvertisingStatusEnum.DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING

            c_res = campaign_svc.mutate_campaigns(customer_id=DST_CUSTOMER_ID, operations=[c_op]).results[0].resource_name
            dst_camp_id = int(c_res.split("/")[-1])
            dst_camp_res = c_res
            dst_existing_camps[dst_name] = (dst_camp_id, dst_camp_res)
            print(f"  ✅ Campanha criada com sucesso (PAUSADA): {c_res}")

        # -----------------------------------------------------------
        # B. Clonar Critérios de Campanha (Geo Targets, Línguas e Negativas)
        # -----------------------------------------------------------
        dst_existing_criteria = set()
        for r in ga.search(customer_id=DST_CUSTOMER_ID, query=f"SELECT campaign_criterion.criterion_id, campaign_criterion.negative FROM campaign_criterion WHERE campaign.id = {dst_camp_id}"):
            dst_existing_criteria.add((r.campaign_criterion.criterion_id, r.campaign_criterion.negative))

        q_src_crit = f"""
            SELECT 
                campaign_criterion.criterion_id,
                campaign_criterion.location.geo_target_constant,
                campaign_criterion.language.language_constant,
                campaign_criterion.keyword.text,
                campaign_criterion.keyword.match_type,
                campaign_criterion.negative
            FROM campaign_criterion
            WHERE campaign.id = {src_camp_id}
        """
        crit_ops = []
        for r in ga.search(customer_id=SRC_CUSTOMER_ID, query=q_src_crit):
            cc = r.campaign_criterion
            if (cc.criterion_id, cc.negative) in dst_existing_criteria:
                continue

            op = client.get_type("CampaignCriterionOperation")
            c_crit = op.create
            c_crit.campaign = dst_camp_res
            c_crit.negative = cc.negative

            if cc.location.geo_target_constant:
                c_crit.location.geo_target_constant = cc.location.geo_target_constant
                crit_ops.append(op)
            elif cc.language.language_constant:
                c_crit.language.language_constant = cc.language.language_constant
                crit_ops.append(op)
            elif cc.keyword.text and cc.negative:
                c_crit.keyword.text = cc.keyword.text
                c_crit.keyword.match_type = cc.keyword.match_type
                crit_ops.append(op)

        if crit_ops:
            try:
                for i in range(0, len(crit_ops), 50):
                    camp_crit_svc.mutate_campaign_criteria(customer_id=DST_CUSTOMER_ID, operations=crit_ops[i:i+50])
                print(f"  ✅ {len(crit_ops)} critérios de segmentação/negativas aplicados na campanha.")
            except GoogleAdsException as ex:
                print(f"  ⚠️ Aviso ao aplicar critérios de campanha: {ex.failure.errors[0].message}")

        # -----------------------------------------------------------
        # C. Clonar Grupos de Anúncios e Anúncios
        # -----------------------------------------------------------
        dst_existing_ags = {}
        for r in ga.search(customer_id=DST_CUSTOMER_ID, query=f"SELECT ad_group.id, ad_group.name, ad_group.resource_name FROM ad_group WHERE campaign.id = {dst_camp_id} AND ad_group.status != 'REMOVED'"):
            dst_existing_ags[r.ad_group.name] = (r.ad_group.id, r.ad_group.resource_name)

        q_src_ags = f"SELECT ad_group.id, ad_group.name, ad_group.status, ad_group.cpc_bid_micros FROM ad_group WHERE campaign.id = {src_camp_id} AND ad_group.status != 'REMOVED'"
        for src_ag in ga.search(customer_id=SRC_CUSTOMER_ID, query=q_src_ags):
            ag_name = src_ag.ad_group.name
            src_ag_id = src_ag.ad_group.id

            if ag_name in dst_existing_ags:
                dst_ag_id, dst_ag_res = dst_existing_ags[ag_name]
            else:
                ag_op = client.get_type("AdGroupOperation")
                ag_c = ag_op.create
                ag_c.name = ag_name
                ag_c.campaign = dst_camp_res
                ag_c.status = client.enums.AdGroupStatusEnum.ENABLED
                ag_c.type_ = client.enums.AdGroupTypeEnum.SEARCH_STANDARD
                ag_res = ag_svc.mutate_ad_groups(customer_id=DST_CUSTOMER_ID, operations=[ag_op]).results[0].resource_name
                dst_ag_id = int(ag_res.split("/")[-1])
                dst_ag_res = ag_res
                dst_existing_ags[ag_name] = (dst_ag_id, dst_ag_res)
                print(f"    📦 Grupo de anúncios criado: {ag_name}")

            # -----------------------------------------------------------
            # D. Clonar Keywords do Grupo de Anúncios
            # -----------------------------------------------------------
            dst_existing_kws = set()
            for r in ga.search(customer_id=DST_CUSTOMER_ID, query=f"SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type FROM ad_group_criterion WHERE ad_group.id = {dst_ag_id} AND ad_group_criterion.status != 'REMOVED'"):
                dst_existing_kws.add((r.ad_group_criterion.keyword.text.lower(), r.ad_group_criterion.keyword.match_type.name))

            q_src_kws = f"SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type FROM ad_group_criterion WHERE ad_group.id = {src_ag_id} AND ad_group_criterion.status != 'REMOVED' AND ad_group_criterion.negative = FALSE"
            kw_ops = []
            for kw_row in ga.search(customer_id=SRC_CUSTOMER_ID, query=q_src_kws):
                kw_text = kw_row.ad_group_criterion.keyword.text
                kw_match = kw_row.ad_group_criterion.keyword.match_type
                if (kw_text.lower(), kw_match.name) in dst_existing_kws:
                    continue
                kw_op = client.get_type("AdGroupCriterionOperation")
                c_kw = kw_op.create
                c_kw.ad_group = dst_ag_res
                c_kw.status = client.enums.AdGroupCriterionStatusEnum.ENABLED
                c_kw.keyword.text = kw_text
                c_kw.keyword.match_type = kw_match
                kw_ops.append(kw_op)

            if kw_ops:
                batch_size = 50
                added_kws = 0
                for i in range(0, len(kw_ops), batch_size):
                    batch = kw_ops[i:i+batch_size]
                    try:
                        agc_svc.mutate_ad_group_criteria(customer_id=DST_CUSTOMER_ID, operations=batch)
                        added_kws += len(batch)
                    except GoogleAdsException as ex:
                        for err in ex.failure.errors:
                            print(f"      ⚠️ Falha ao adicionar keywords: {err.message}")
                print(f"      🔑 {added_kws} palavras-chave adicionadas em [{ag_name}].")

            # -----------------------------------------------------------
            # E. Clonar Anúncios Responsivos (RSAs)
            # -----------------------------------------------------------
            has_ad = False
            for _ in ga.search(customer_id=DST_CUSTOMER_ID, query=f"SELECT ad_group_ad.ad.id FROM ad_group_ad WHERE ad_group.id = {dst_ag_id} AND ad_group_ad.status != 'REMOVED'"):
                has_ad = True
                break

            if not has_ad:
                q_src_ads = f"""
                    SELECT 
                        ad_group_ad.ad.responsive_search_ad.headlines,
                        ad_group_ad.ad.responsive_search_ad.descriptions,
                        ad_group_ad.ad.final_urls
                    FROM ad_group_ad 
                    WHERE ad_group.id = {src_ag_id} AND ad_group_ad.status != 'REMOVED'
                """
                ad_ops = []
                for ad_row in ga.search(customer_id=SRC_CUSTOMER_ID, query=q_src_ads):
                    rsa = ad_row.ad_group_ad.ad.responsive_search_ad
                    is_odonto = "odonto" in ag_name.lower() or "dental" in ag_name.lower()

                    ad_op = client.get_type("AdGroupAdOperation")
                    aga = ad_op.create
                    aga.ad_group = dst_ag_res
                    aga.status = client.enums.AdGroupAdStatusEnum.ENABLED

                    final_url = adapt_url(ad_row.ad_group_ad.ad.final_urls[0] if ad_row.ad_group_ad.ad.final_urls else "", slug, is_odonto)
                    aga.ad.final_urls.append(final_url)

                    # Headlines (Max 15)
                    headlines_seen = set()
                    for h in rsa.headlines:
                        text = adapt_text(h.text)[:30]
                        if text and text not in headlines_seen:
                            headlines_seen.add(text)
                            h_asset = client.get_type("AdTextAsset")
                            h_asset.text = text
                            if h.pinned_field:
                                h_asset.pinned_field = h.pinned_field
                            aga.ad.responsive_search_ad.headlines.append(h_asset)

                    # Descriptions (Max 4)
                    desc_seen = set()
                    for d in rsa.descriptions:
                        text = adapt_text(d.text)[:90]
                        if text and text not in desc_seen:
                            desc_seen.add(text)
                            d_asset = client.get_type("AdTextAsset")
                            d_asset.text = text
                            if d.pinned_field:
                                d_asset.pinned_field = d.pinned_field
                            aga.ad.responsive_search_ad.descriptions.append(d_asset)

                    ad_op.policy_validation_parameter.ignorable_policy_topics.append("CAPITALIZATION")
                    ad_ops.append(ad_op)

                if ad_ops:
                    try:
                        aga_svc.mutate_ad_group_ads(customer_id=DST_CUSTOMER_ID, operations=ad_ops)
                        print(f"      📢 Anúncio RSA criado com sucesso para [{ag_name}].")
                    except GoogleAdsException as ex:
                        print(f"      ⚠️ Falha ao criar RSA em [{ag_name}]:")
                        for err in ex.failure.errors:
                            print(f"         - {err.message}")

    print("\n" + "=" * 60)
    print("🏁 Clonagem concluída com sucesso!")
    print("=" * 60)

if __name__ == "__main__":
    main()
