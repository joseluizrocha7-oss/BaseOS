# -*- coding: utf-8 -*-
"""
ajustar_foco_100_porcento_amil.py
Garante que a conta 524-461-9943 (amilspsaude.com.br) seja 100% focada exclusivamente em AMIL:
1. Pausa definitivamente todos os grupos de outras operadoras (Unimed Sorocaba, Unimed Jundiaí, Sobam Jundiaí).
2. Pausa palavras-chave de outras operadoras no Grupo de anúncios Jundiaí.
3. Atualiza o anúncio RSA do Grupo de anúncios Jundiaí para remover 'Sobam' e focar 100% em Amil.
4. Adiciona lista de palavras-chave negativas de concorrentes/outras operadoras em todas as 6 campanhas.
"""
import io
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException
from google.protobuf import field_mask_pb2

CUSTOMER_ID = "5244619943"
YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"

OUTRAS_OPERADORAS_NEGATIVAS = [
    "unimed", "sobam", "gndi", "notredame", "notre dame",
    "intermedica", "bradesco saude", "bradesco", "sulamerica", "sul america",
    "porto seguro saude", "porto seguro", "prevent senior", "hapvida",
    "santa saude", "trisaude", "plena saude", "sao cristovao",
    "biovida", "assim saude", "sompo", "care plus", "omint", "alice saude"
]

def main():
    print("=" * 65)
    print("🎯 AJUSTANDO CONTA PARA 100% FOCO EXCLUSIVO EM AMIL")
    print("=" * 65 + "\n")

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")
    ag_svc = client.get_service("AdGroupService")
    agc_svc = client.get_service("AdGroupCriterionService")
    aga_svc = client.get_service("AdGroupAdService")
    camp_crit_svc = client.get_service("CampaignCriterionService")

    # 1. PAUSAR GRUPOS DE OUTRAS OPERADORAS
    print("🛑 1. Pausando grupos de outras operadoras...")
    q_groups = """
        SELECT 
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group.status,
            ad_group.resource_name
        FROM ad_group
        WHERE campaign.status != 'REMOVED' AND ad_group.status != 'REMOVED'
    """
    groups_to_pause = ["Grupo Operadora Unimed Sorocaba", "Grupo Operadora Sobam Jundiaí", "Grupo Operadora Unimed Jundiaí"]
    ag_ops = []
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_groups):
        if r.ad_group.name in groups_to_pause and r.ad_group.status.name != "PAUSED":
            op = client.get_type("AdGroupOperation")
            ag = op.update
            ag.resource_name = r.ad_group.resource_name
            ag.status = client.enums.AdGroupStatusEnum.PAUSED
            client.copy_from(op.update_mask, field_mask_pb2.FieldMask(paths=["status"]))
            ag_ops.append(op)
            print(f"  • Pausando grupo: [{r.campaign.name}] -> {r.ad_group.name}")

    if ag_ops:
        ag_svc.mutate_ad_groups(customer_id=CUSTOMER_ID, operations=ag_ops)
        print(f"✅ {len(ag_ops)} grupos de outras operadoras PAUSADOS com sucesso.")
    else:
        print("ℹ️ Grupos de outras operadoras já estavam pausados.")

    # 2. PAUSAR KEYWORDS DE OUTRAS OPERADORAS EM GRUPOS ATIVOS
    print("\n🛑 2. Pausando palavras-chave de outras operadoras nos grupos ativos...")
    q_kws = """
        SELECT 
            campaign.name,
            ad_group.name,
            ad_group_criterion.criterion_id,
            ad_group_criterion.resource_name,
            ad_group_criterion.keyword.text,
            ad_group_criterion.status
        FROM ad_group_criterion
        WHERE campaign.status != 'REMOVED' AND ad_group.status = 'ENABLED' AND ad_group_criterion.status = 'ENABLED'
    """
    kw_ops = []
    other_terms = ["sobam", "unimed", "gndi", "notredame"]
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_kws):
        kw_text = r.ad_group_criterion.keyword.text.lower()
        if any(t in kw_text for t in other_terms):
            op = client.get_type("AdGroupCriterionOperation")
            agc = op.update
            agc.resource_name = r.ad_group_criterion.resource_name
            agc.status = client.enums.AdGroupCriterionStatusEnum.PAUSED
            client.copy_from(op.update_mask, field_mask_pb2.FieldMask(paths=["status"]))
            kw_ops.append(op)
            print(f"  • Pausando KW: \"{r.ad_group_criterion.keyword.text}\" em [{r.ad_group.name}]")

    if kw_ops:
        agc_svc.mutate_ad_group_criteria(customer_id=CUSTOMER_ID, operations=kw_ops)
        print(f"✅ {len(kw_ops)} palavras-chave de outras operadoras PAUSADAS.")
    else:
        print("ℹ️ Nenhuma palavra-chave de outra operadora ativa em grupos de saúde.")

    # 3. ATUALIZAR RSA DO GRUPO JUNDIAÍ (100% AMIL)
    print("\n✨ 3. Atualizando Anúncio RSA do Grupo Jundiaí para 100% Amil...")
    q_ad_jundiai = """
        SELECT 
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group_ad.resource_name,
            ad_group_ad.status
        FROM ad_group_ad
        WHERE campaign.name = '[ABR] - SAUDE - PESQUISA - JUNDIAI' 
          AND ad_group.name = 'Grupo de anúncios Jundiaí'
          AND ad_group_ad.status != 'REMOVED'
    """
    jundiai_headlines = [
        "Plano de Saúde Jundiaí",
        "Amil Jundiaí | Tabela 2026",
        "Convênio Médico Jundiaí",
        "Hospital Pitangueiras Amil",
        "Cotação Amil em Jundiaí",
        "Tabela Amil 2026 Atualizada",
        "Planos Amil Bronze SP Mais",
        "Amil Saúde em Jundiaí",
        "Economia de até 35% no CNPJ",
        "PME a partir de 2 Vidas",
        "Redução Total de Carências",
        "Atendimento em Várzea e Itupeva",
        "Hospital Paulo Sacramento",
        "Cote Direto no WhatsApp",
        "ABR Corretora Autorizada"
    ]
    jundiai_descriptions = [
        "Planos de Saúde Amil em Jundiaí e Região. Bronze SP Mais, Prata e Ouro. Simule Online.",
        "Tabela Amil 2026 para Empresas e Famílias em Jundiaí. Economia no CNPJ e MEI.",
        "Atendimento no Hospital Pitangueiras e Paulo Sacramento. Cotação Rápida no WhatsApp.",
        "Redução Total de Carências e Consultoria Especializada com a ABR Corretora."
    ]

    for r in ga.search(customer_id=CUSTOMER_ID, query=q_ad_jundiai):
        old_ad_res = r.ad_group_ad.resource_name
        ag_res = f"customers/{CUSTOMER_ID}/adGroups/{r.ad_group.id}"

        rem_op = client.get_type("AdGroupAdOperation")
        rem_op.remove = old_ad_res

        new_op = client.get_type("AdGroupAdOperation")
        aga = new_op.create
        aga.ad_group = ag_res
        aga.status = client.enums.AdGroupAdStatusEnum.ENABLED
        aga.ad.final_urls.append("https://amilspsaude.com.br/jundiai/")
        aga.ad.responsive_search_ad.path1 = "Amil"
        aga.ad.responsive_search_ad.path2 = "Jundiai"

        for h in jundiai_headlines:
            h_asset = client.get_type("AdTextAsset")
            h_asset.text = h[:30]
            aga.ad.responsive_search_ad.headlines.append(h_asset)

        for d in jundiai_descriptions:
            d_asset = client.get_type("AdTextAsset")
            d_asset.text = d[:90]
            aga.ad.responsive_search_ad.descriptions.append(d_asset)

        new_op.policy_validation_parameter.ignorable_policy_topics.append("CAPITALIZATION")
        new_op.policy_validation_parameter.ignorable_policy_topics.append("DESTINATION_NOT_WORKING")

        try:
            aga_svc.mutate_ad_group_ads(customer_id=CUSTOMER_ID, operations=[new_op, rem_op])
            print("  ✅ Anúncio de Jundiaí atualizado com sucesso (100% Amil, zero menções a Sobam).")
        except GoogleAdsException as ex:
            print("  ⚠️ Erro ao atualizar RSA de Jundiaí:", ex.failure.errors[0].message)

    # 4. ADICIONAR NEGATIVAS DE OUTRAS OPERADORAS NAS 6 CAMPANHAS
    print("\n🛡️ 4. Adicionando lista de negativas de outras operadoras nas 6 campanhas...")
    q_camps = "SELECT campaign.id, campaign.name, campaign.resource_name FROM campaign WHERE campaign.status != 'REMOVED'"
    
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_camps):
        camp_name = r.campaign.name
        camp_res = r.campaign.resource_name
        camp_id = r.campaign.id

        # Buscar negativas existentes na campanha
        q_existing_neg = f"""
            SELECT campaign_criterion.keyword.text 
            FROM campaign_criterion 
            WHERE campaign.id = {camp_id} AND campaign_criterion.negative = TRUE AND campaign_criterion.status != 'REMOVED'
        """
        existing_negs = set()
        for ccr in ga.search(customer_id=CUSTOMER_ID, query=q_existing_neg):
            existing_negs.add(ccr.campaign_criterion.keyword.text.lower())

        neg_ops = []
        for term in OUTRAS_OPERADORAS_NEGATIVAS:
            if term.lower() not in existing_negs:
                op = client.get_type("CampaignCriterionOperation")
                cc = op.create
                cc.campaign = camp_res
                cc.negative = True
                cc.keyword.text = term
                cc.keyword.match_type = client.enums.KeywordMatchTypeEnum.PHRASE
                neg_ops.append(op)

        if neg_ops:
            try:
                camp_crit_svc.mutate_campaign_criteria(customer_id=CUSTOMER_ID, operations=neg_ops)
                print(f"  ✅ {len(neg_ops)} palavras negativas adicionadas à campanha [{camp_name}].")
            except GoogleAdsException as ex:
                print(f"  ⚠️ Erro ao adicionar negativas em [{camp_name}]:", ex.failure.errors[0].message)
        else:
            print(f"  ℹ️ Todas as negativas já estavam presentes em [{camp_name}].")

    print("\n" + "=" * 65)
    print("🏁 CONTA 100% BLINDADA E FOCADA EXCLUSIVAMENTE EM AMIL!")
    print("=" * 65)

if __name__ == "__main__":
    main()
