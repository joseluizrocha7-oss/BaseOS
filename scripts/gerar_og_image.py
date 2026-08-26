# -*- coding: utf-8 -*-
"""
gerar_og_image.py
Gera imagem OpenGraph (1200x630) de alto impacto e perfeitamente otimizada para WhatsApp e Redes Sociais.
Garante que os textos e elementos principais fiquem na 'Safe Zone' central (630x630).
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(BASE_DIR, "sites", "lp-amil-sp", "img")
OUTPUT_PATH = os.path.join(IMG_DIR, "og-image.png")

WIDTH = 1200
HEIGHT = 630

def create_gradient(width, height, c1, c2):
    """Cria um fundo degradê vertical/diagonal sofisticado."""
    base = Image.new("RGBA", (width, height), c1)
    top = Image.new("RGBA", (width, height), c2)
    mask = Image.new("L", (width, height))
    mask_data = []
    for y in range(height):
        for x in range(width):
            # Gradiente diagonal suave
            val = int(255 * (0.6 * (x / width) + 0.4 * (y / height)))
            mask_data.append(min(255, max(0, val)))
    mask.putdata(mask_data)
    base.paste(top, (0, 0), mask)
    return base

def main():
    print("🎨 Gerando nova imagem OG Image (1200x630)...")

    # 1. Base Gradient (Navy Amil Blue: #021B33 to #003B6F)
    c_dark = (2, 27, 51, 255)
    c_mid = (0, 60, 115, 255)
    c_cyan = (0, 163, 224, 255)
    c_gold = (255, 193, 7, 255)
    c_white = (255, 255, 255, 255)
    c_gray = (200, 220, 240, 255)

    img = create_gradient(WIDTH, HEIGHT, c_dark, c_mid)
    draw = ImageDraw.Draw(img)

    # 2. Inserir Doctor / Imagem de fundo com blend suave à direita
    doc_path = os.path.join(IMG_DIR, "doctor.webp")
    if not os.path.exists(doc_path):
        doc_path = os.path.join(IMG_DIR, "hero_family.webp")

    if os.path.exists(doc_path):
        doc_img = Image.open(doc_path).convert("RGBA")
        # Redimensionar para caber na lateral direita
        doc_w = int(HEIGHT * (doc_img.width / doc_img.height))
        doc_img = doc_img.resize((doc_w, HEIGHT), Image.Resampling.LANCZOS)

        # Criar máscara de transição gradiente
        doc_mask = Image.new("L", (doc_w, HEIGHT))
        mask_d = []
        for y in range(HEIGHT):
            for x in range(doc_w):
                # Fade in da esquerda para a direita
                fade = int(255 * (x / doc_w) ** 1.8)
                mask_d.append(fade)
        doc_mask.putdata(mask_d)

        # Posicionar na direita
        pos_x = WIDTH - doc_w + 80
        img.paste(doc_img, (pos_x, 0), doc_mask)

    # Redefinir draw após paste
    draw = ImageDraw.Draw(img)

    # 3. Adicionar brilhos de luz e linhas de design sutil
    draw.ellipse([60, -100, 450, 250], fill=(0, 163, 224, 40))
    draw.ellipse([WIDTH - 300, HEIGHT - 200, WIDTH + 100, HEIGHT + 200], fill=(0, 60, 115, 60))

    # Carregar fontes do Windows
    font_title = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 52)
    font_sub = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 34)
    font_badge = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 20)
    font_item = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 23)
    font_foot = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 19)

    # ============================================================
    # COMPOSIÇÃO DENTRO DA SAFE ZONE CENTRAL (X: 70 a 780)
    # ============================================================

    # A. Top Badge: "ABR CORRETORA • CANAL CREDENCIADO"
    badge_x, badge_y = 75, 65
    badge_text = "ABR CORRETORA  •  CREDENCIADA AUTORIZADA"
    bbox = draw.textbbox((badge_x, badge_y), badge_text, font=font_badge)
    pad_x, pad_y = 16, 8
    badge_rect = [bbox[0] - pad_x, bbox[1] - pad_y, bbox[2] + pad_x, bbox[3] + pad_y]
    
    # Desenhar cápsula do badge com borda ciano
    draw.rounded_rectangle(badge_rect, radius=18, fill=(0, 40, 80, 220), outline=(0, 163, 224, 255), width=2)
    draw.text((badge_x, badge_y), badge_text, fill=c_cyan, font=font_badge)

    # B. Headline Principal
    h1_y = 135
    draw.text((75, h1_y), "Planos de Saúde Amil", fill=c_white, font=font_title)
    draw.text((75, h1_y + 62), "São Paulo e Região", fill=c_gold, font=font_title)

    # C. Subtitle
    sub_y = 280
    draw.text((75, sub_y), "Tabela de Preços & Cotação 2026", fill=c_gray, font=font_sub)

    # D. Badges / Checklist de Destaques
    items = [
        "•  PME a partir de 2 vidas (CNPJ e MEI)",
        "•  Redução de Carência e Ampla Rede Médica",
        "•  Atendimento Rápido e Consultivo via WhatsApp"
    ]
    item_y = 355
    for it in items:
        # Pílula de fundo sutil
        draw.text((80, item_y), it, fill=c_white, font=font_item)
        item_y += 44

    # E. Barra Inferior de Confiança / Legal
    foot_y = 540
    draw.line([(75, foot_y), (WIDTH - 75, foot_y)], fill=(255, 255, 255, 60), width=1)
    
    foot_text = "Registro SUSEP nº 232146144  •  CNPJ 28.708.864/0001-81  •  www.amilspsaude.com.br"
    draw.text((75, foot_y + 22), foot_text, fill=(180, 205, 230, 255), font=font_foot)

    # Salvar nos diretórios principais e de cidades
    os.makedirs(IMG_DIR, exist_ok=True)
    img.convert("RGB").save(OUTPUT_PATH, "PNG", quality=95, optimize=True)
    print(f"✅ Imagem salva em: {OUTPUT_PATH}")

    # Replicar para pastas de cidades
    for city in ["sorocaba", "campinas", "abc", "jundiai", "indaiatuba"]:
        city_img_dir = os.path.join(BASE_DIR, "sites", "lp-amil-sp", city, "img")
        if os.path.exists(os.path.join(BASE_DIR, "sites", "lp-amil-sp", city)):
            os.makedirs(city_img_dir, exist_ok=True)
            img.convert("RGB").save(os.path.join(city_img_dir, "og-image.png"), "PNG", quality=95, optimize=True)
            print(f"✅ Replicado para: {city}/img/og-image.png")

if __name__ == "__main__":
    main()
