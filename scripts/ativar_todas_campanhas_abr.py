# -*- coding: utf-8 -*-
"""
ativar_todas_campanhas_abr.py
1. Altera todas as 6 campanhas da conta 524-461-9943 para Maximizar Cliques com teto de R$ 6,00 (cpc_bid_ceiling_micros = 6_000_000).
2. Ativa todas as 6 campanhas (status = ENABLED).
3. Garante que todos os grupos de saúde/PME e seus anúncios estejam ATIVOS (ENABLED), mantendo Odonto pausado.
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from google.ads.googleads.client import GoogleAdsClient
from google.protobuf import field_mask_pb2

CUSTOMER_ID = "5244619943"
YAML_PATH = "C:/Users/josel/Documents/A virada/Corretora Saude/google-ads.yaml"

def main():
    print("=" * 65)
    print("ATIVANDO TODAS AS CAMPANHAS E DEFININDO MAXIMIZAR CLIQUES (R$ 6,00)")
    print("=" * 65 + "\n")

    client = GoogleAdsClient.load_from_storage(YAML_PATH)
    ga = client.get_service("GoogleAdsService")
    camp_svc = client.get_service("CampaignService")
    ag_svc = client.get_service("AdGroupService")
    aga_svc = client.get_service("AdGroupAdService")

    # 1. Buscar todas as campanhas ativas/pausadas
    q_camps = """
        SELECT 
            campaign.id, 
            campaign.name, 
            campaign.status, 
            campaign.resource_name 
        FROM campaign 
        WHERE campaign.status != 'REMOVED'
    """
    camp_ops = []
    camps_info = []
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_camps):
        camps_info.append(r.campaign.name)
        op = client.get_type("CampaignOperation")
        c = op.update
        c.resource_name = r.campaign.resource_name
        c.status = client.enums.CampaignStatusEnum.ENABLED
        c.target_spend.cpc_bid_ceiling_micros = 6_000_000 # R$ 6,00

        client.copy_from(
            op.update_mask,
            field_mask_pb2.FieldMask(paths=[
                "status",
                "target_spend.cpc_bid_ceiling_micros"
            ])
        )
        camp_ops.append(op)

    if camp_ops:
        res = camp_svc.mutate_campaigns(customer_id=CUSTOMER_ID, operations=camp_ops)
        print(f"✅ {len(res.results)} Campanhas ATIVADAS com Maximizar Cliques (Teto R$ 6,00):")
        for name in camps_info:
            print(f"  • {name} ➔ ATIVA (ENABLED) | CPC Máx: R$ 6,00")

    # 2. Ativar Grupos de Anúncios de Saúde (mantendo Odonto pausado)
    print("\n📦 Verificando status dos Grupos de Anúncios...")
    q_ags = """
        SELECT 
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group.status,
            ad_group.resource_name
        FROM ad_group
        WHERE ad_group.status != 'REMOVED'
    """
    ag_ops = []
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_ags):
        is_odonto = "odonto" in r.ad_group.name.lower() or "dental" in r.ad_group.name.lower()
        if not is_odonto and r.ad_group.status.name != "ENABLED":
            op = client.get_type("AdGroupOperation")
            ag = op.update
            ag.resource_name = r.ad_group.resource_name
            ag.status = client.enums.AdGroupStatusEnum.ENABLED
            client.copy_from(op.update_mask, field_mask_pb2.FieldMask(paths=["status"]))
            ag_ops.append(op)
            print(f"  • Ativando grupo: [{r.campaign.name}] -> {r.ad_group.name}")

    if ag_ops:
        res_ag = ag_svc.mutate_ad_groups(customer_id=CUSTOMER_ID, operations=ag_ops)
        print(f"✅ {len(res_ag.results)} Grupos de Saúde ativados!")
    else:
        print("ℹ️ Todos os grupos de Saúde já estavam ativos.")

    # 3. Ativar Anúncios de Saúde
    print("\n📝 Verificando status dos Anúncios...")
    q_ads = """
        SELECT 
            campaign.name,
            ad_group.name,
            ad_group_ad.resource_name,
            ad_group_ad.status
        FROM ad_group_ad
        WHERE ad_group_ad.status != 'REMOVED'
    """
    ad_ops = []
    for r in ga.search(customer_id=CUSTOMER_ID, query=q_ads):
        is_odonto = "odonto" in r.ad_group.name.lower() or "dental" in r.ad_group.name.lower()
        if not is_odonto and r.ad_group_ad.status.name != "ENABLED":
            op = client.get_type("AdGroupAdOperation")
            aga = op.update
            aga.resource_name = r.ad_group_ad.resource_name
            aga.status = client.enums.AdGroupAdStatusEnum.ENABLED
            client.copy_from(op.update_mask, field_mask_pb2.FieldMask(paths=["status"]))
            ad_ops.append(op)
            print(f"  • Ativando anúncio em: [{r.campaign.name}] -> {r.ad_group.name}")

    if ad_ops:
        res_ads = aga_svc.mutate_ad_group_ads(customer_id=CUSTOMER_ID, operations=ad_ops)
        print(f"✅ {len(res_ads.results)} Anúncios ativados!")
    else:
        print("ℹ️ Todos os anúncios de Saúde já estavam ativos.")

    print("\n" + "=" * 65)
    print("🚀 TODAS AS CAMPANHAS E ANÚNCIOS ESTÃO ATIVOS EM PRODUÇÃO!")
    print("=" * 65)

if __name__ == "__main__":
    main()
