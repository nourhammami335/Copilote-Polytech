#!/usr/bin/env python3
"""Normalise les 2 JSON Decathlon bruts (chaussettes.json, velo.json) en data/products.json.
Usage: python3 scripts/build-data.py <dossier_json_bruts>
Les avis, accessoires et infos réparabilité sont des données de DÉMO ajoutées par l'équipe."""
import json, re, sys, os
src = sys.argv[1] if len(sys.argv) > 1 else '.'
out = os.path.join(os.path.dirname(__file__), '..', 'data', 'products.json')
load = lambda f: json.load(open(os.path.join(src, f + '.json'), encoding='utf-8'))
clean = lambda h: re.sub(r'<[^>]+>', '', h or '').strip()

def sizes_of(model):
    seen = {}
    for s in model['skus']:
        if s.get('state') == 'INACTIVE': continue
        seen[s['size']] = {'label': s['size'], 'available': bool(s.get('availability')),
                           'stores': len(s.get('availableInStores') or []), 'price': s['price'],
                           'oldPrice': s.get('previousPrice'), 'discountRate': s.get('discountRate')}
    return list(seen.values())

def variants_of(d):
    res = []
    for m in d['models']:
        imgs = [i['url'] for i in m['medias']['images']['product']][:8]
        sz = sizes_of(m)
        res.append({'id': m['modelId'], 'label': m['colors'][0]['colorLabel'], 'hex': m['colors'][0]['colorHexa'],
                    'name': re.sub(r'\s+', ' ', m['webLabel']), 'images': imgs, 'sizes': sz,
                    'price': min(s['price'] for s in sz) if sz else None,
                    'pack': (m['skus'][0].get('itemQuantity') or 1),
                    'composition': m.get('composition')})
    return res

def common(d, pid, archetype, sport):
    return {'id': pid, 'archetype': archetype, 'name': d['webLabel'], 'brand': d['brandLabel'], 'sport': sport,
            'tagline': d['catchline'].replace('\n', ' '), 'description': clean(d['description']),
            'designedFor': d['designedFor'], 'rating': d['reviews'], 'variants': variants_of(d),
            'benefits': [{'label': b['productBenefitLabel'], 'value': b['productBenefitValue']} for b in d['productBenefits']],
            'features': [{'title': f['functionalityTitle'], 'text': f['functionalityValue']} for f in d['functionalities']],
            'structuration': {s['structurationTypeLabel']: [] for s in d['structurationValues']},
            'care': [c['name'] for c in d['careInstructions']], 'careSymbols': [c['careSymbolLabel'] for c in d['careSymbols']],
            'guarantee': re.sub(r'^(\d+)$', r'\1 an de garantie', d['guarantee'].strip()).replace('\n', ' · '), 'weight': d['communicationWeight'],
            'labTests': d['labTests'], 'usageRestriction': d.get('usageRestriction'), 'notice': d.get('notice'),
            'co2': d.get('climateImpactKgCO2e'), 'url': 'https://www.decathlon.fr/' + d['url']}

def fill_struct(p, d):
    for s in d['structurationValues']:
        p['structuration'][s['structurationTypeLabel']].append(s['structurationValueLabel'])

# ---------- Chaussettes ----------
c = load('chaussettes')
soc = common(c, 'chaussettes-rs100', 'everyday', 'Tennis')
fill_struct(soc, c)
soc['co2'] = {k: round(float(v), 3) for k, v in c['climateImpactKgCO2e'].items()}
soc['sizeGuide'] = {'type': 'shoe', 'rows': [
    {'size': '35/38', 'from': 35, 'to': 38}, {'size': '39/42', 'from': 39, 'to': 42}, {'size': '43/46', 'from': 43, 'to': 46}]}
soc['packs'] = [{'qty': 3, 'label': 'Lot de 3 paires', 'hint': 'Le plus économique : une paire à ~1,30 €'}]
soc['durability'] = [  # score 0-5, tirés des bénéfices produit
    {'label': 'Résistance (talon/pointe)', 'score': 4, 'why': 'Talon et pointe renforcés.'},
    {'label': 'Confort', 'score': 5, 'why': '79 % coton, bouclette sous le pied.'},
    {'label': 'Maintien', 'score': 3, 'why': '1 % élasthanne : maintien correct, pas compressif.'},
    {'label': 'Séchage rapide', 'score': 2, 'why': 'Le coton sèche plus lentement que le synthétique.'}]
soc['accessories'] = [
    {'name': 'Balles de tennis Artengo TB 100 (x3)', 'why': 'Pour s’y mettre avec les mêmes marques que le pied.', 'icon': '🎾'},
    {'name': 'Chaussures de tennis Artengo', 'why': 'Des chaussettes à bouclette + bonne semelle = moins d’ampoules.', 'icon': '👟'},
    {'name': 'Sac de lavage pour linge délicat', 'why': 'Programme délicat 40 °C : elles durent plus longtemps.', 'icon': '🧺'}]
soc['secondLife'] = {'headline': 'Un petit prix, pas un petit impact',
    'points': ['Empreinte carbone estimée : %.2f kg CO₂e par lot (dont %.2f à l’usage).' % (soc['co2']['total'], soc['co2']['use']),
               'Laver à 40 °C et programme délicat prolonge la durée de vie.',
               'Une chaussette trouée ? Raccommodage « darning » ou chiffons : les fibres de coton sont réutilisables.'],
    'repairScore': 2, 'repairLabel': 'Réparable à la maison (raccommodage)'}
soc['situations'] = [
    {'title': 'Premier set de tennis', 'text': 'Bouclette sous le talon et les orteils : moins de frottements quand on court latéralement.'},
    {'title': 'Badminton, padel, squash', 'text': 'Même confort sur les autres sports de raquette listés pour ce produit.'}]
soc['reviews'] = [
 {'id': 's1', 'author': 'Camille', 'rating': 5, 'date': '2026-10-12', 'verified': True, 'helpful': 41, 'text': 'Parfaites pour mes débuts au tennis : aucune ampoule après 2 h de jeu, la bouclette fait vraiment la différence au talon.'},
 {'id': 's2', 'author': 'Marc', 'rating': 4, 'date': '2026-09-03', 'verified': True, 'helpful': 18, 'text': 'Bon rapport qualité/prix pour un lot de 3. Elles tiennent le lavage à 40 °C mais le blanc jaunit un peu au bout de quelques mois.'},
 {'id': 's3', 'author': 'Léa', 'rating': 2, 'date': '2026-08-21', 'verified': True, 'helpful': 27, 'text': 'Taille 39/42 un peu grande pour mon pied (je fais du 39). Je prendrais la taille en dessous. Sinon qualité correcte.'},
 {'id': 's4', 'author': 'xX_promo_Xx', 'rating': 5, 'date': '2026-11-01', 'verified': False, 'helpful': 0, 'text': 'SUPER PRODUIT!!! achetez maintenant sur mon site http://promo-chaussettes.example -50% !!!'},
 {'id': 's5', 'author': 'Antoine', 'rating': 1, 'date': '2026-07-14', 'verified': False, 'helpful': 1, 'text': 'Livraison en retard de 3 jours.'},
 {'id': 's6', 'author': 'Sofia', 'rating': 5, 'date': '2026-06-30', 'verified': True, 'helpful': 12, 'text': 'Je les utilise aussi pour le badminton en salle, elles amortissent bien. Je rachète.'},
 {'id': 's7', 'author': 'Yanis', 'rating': 3, 'date': '2026-05-05', 'verified': True, 'helpful': 9, 'text': 'Un peu chaudes en été car le coton garde l’humidité. Pour un usage intense je choisirais du synthétique.'}]

# ---------- Vélo gravel ----------
v = load('velo')
bike = common(v, 'gravel-af-apex', 'technical', 'Gravel')
fill_struct(bike, v)
f = {x['functionalityTitle']: x['functionalityValue'] for x in v['functionalities']}
bike['sizeGuide'] = {'type': 'height', 'rows': [
    {'size': 'XS', 'from': 154, 'to': 165, 'weight': 10.50, 'seatpost': '300 mm'},
    {'size': 'S', 'from': 165, 'to': 173, 'weight': 10.70, 'seatpost': '300 mm'},
    {'size': 'M', 'from': 173, 'to': 180, 'weight': 10.88, 'seatpost': '350 mm'},
    {'size': 'L', 'from': 180, 'to': 188, 'weight': 10.95, 'seatpost': '350 mm'},
    {'size': 'XL', 'from': 188, 'to': 200, 'weight': 10.98, 'seatpost': '350 mm'}]}
bike['components'] = [
    {'part': 'Cadre', 'value': 'Aluminium 6061 double épaisseur', 'serviceable': 'Garantie à vie', 'icon': '🔩'},
    {'part': 'Fourche', 'value': 'Carbone, pivot aluminium, inserts latéraux', 'serviceable': 'Garantie 5 ans', 'icon': '🍴'},
    {'part': 'Transmission', 'value': 'SRAM Apex 1x12 – plateau 40T – cassette 11/44', 'serviceable': 'Pièces détachées en atelier', 'icon': '⚙️'},
    {'part': 'Freins', 'value': 'Disques hydrauliques SRAM Apex D1 – 160 mm', 'serviceable': 'Purge + plaquettes en atelier', 'icon': '🛑'},
    {'part': 'Roues', 'value': 'Alu 700c, jante 27 mm interne, tubeless ready', 'serviceable': 'Voilage/rayons en atelier', 'icon': '🛞'},
    {'part': 'Pneus', 'value': 'Hutchinson Touareg 45×700 – 590 g – 2,5 à 3,5 bar', 'serviceable': 'Consommable', 'icon': '⭕'},
    {'part': 'Cintre', 'value': 'Alu 6061 T6 Ø31,8 mm, flare 16°', 'serviceable': '2 ans', 'icon': '🪝'},
    {'part': 'Selle & tige', 'value': 'Confort 30°, tige alu Ø27,2 (filtre les vibrations)', 'serviceable': '2 ans', 'icon': '💺'}]
bike['workshop'] = {'leadTime': 'Montage et réglages atelier : 0 à 48 h (délai indicatif du catalogue)',
    'services': [{'name': 'Montage et réglages à la livraison', 'duration': '≈ 45 min'},
                 {'name': 'Passage en tubeless', 'duration': '≈ 30 min'},
                 {'name': 'Purge des freins hydrauliques', 'duration': '≈ 30 min'},
                 {'name': 'Révision annuelle', 'duration': '≈ 1 h 30'}]}
bike['accessories'] = [
    {'name': 'Pédales automatiques', 'why': 'Le vélo est livré avec des pédales plates : Decathlon conseille l’automatique pour exploiter le vélo.', 'icon': '🦶'},
    {'name': 'Sacoches bikepacking', 'why': 'Charge max 110 kg (cycliste + bagages) ; trois inserts sur la fourche.', 'icon': '🎒'},
    {'name': 'Stickers de protection de cadre (réf. 8486947)', 'why': 'Évite les frottements des sacoches sur le cadre.', 'icon': '🩹'},
    {'name': 'Kit anti-crevaison tubeless', 'why': 'Pneus « tubeless ready » : mèches + préventif.', 'icon': '🧴'}]
bike['secondLife'] = {'headline': 'Pensé pour durer, réparable, revendable',
    'points': ['Cadre garanti à vie, fourche carbone 5 ans, composants 2 ans.',
               'Pièces détachées disponibles : lien vers le catalogue pièces Decathlon.',
               'Revente possible sur le marché d’occasion Decathlon (second life) en fin d’usage.',
               'Éviter le jet haute pression et lubrifier la transmission prolonge nettement la durée de vie.'],
    'repairScore': 5, 'repairLabel': 'Très réparable (pièces + atelier)',
    'sparePartsUrl': 'https://www.decathlon.fr/' + v['models'][0]['sparePartsUrl']}
bike['situations'] = [
    {'id': 'commute', 'title': 'Trajet quotidien + chemins', 'text': 'Éclairage avant/arrière et sonnette fournis. Position confort 30° pour la selle.', 'tire': '3,5 bar', 'gear': 'Plateau 40T, 11/44 : monter les bosses en douceur.'},
    {'id': 'gravel', 'title': 'Sortie gravel du dimanche', 'text': 'Pneus 45 mm sur chemins agricoles et forestiers. Tubeless pour rouler à 2,5 bar.', 'tire': '2,5–3 bar', 'gear': '12 vitesses mono plateau : simple, sans dérailleur avant.'},
    {'id': 'bikepacking', 'title': 'Première aventure bikepacking', 'text': 'Inserts de fourche pour porte-bidons/sacoches, charge max 110 kg.', 'tire': '3–3,5 bar', 'gear': 'Cassette 11/44 pour grimper chargé.'}]
bike['reviews'] = [
 {'id': 'v1', 'author': 'Julien', 'rating': 5, 'date': '2026-10-02', 'verified': True, 'helpful': 52, 'text': 'Excellent premier gravel. Passé en tubeless en atelier, la position est confortable, les freins hydrauliques sont puissants. Je fais 178 cm, taille M parfaite.'},
 {'id': 'v2', 'author': 'Nadia', 'rating': 4, 'date': '2026-09-18', 'verified': True, 'helpful': 33, 'text': 'Très bon rapport qualité/prix, mono plateau simple à régler. Les pédales plates fournies sont à changer pour des automatiques.'},
 {'id': 'v3', 'author': 'Pierre', 'rating': 3, 'date': '2026-08-09', 'verified': True, 'helpful': 21, 'text': 'Cassette 11/44 : très bien en côte mais je manque de développement en descente sur route. Cadre et fourche rassurants.'},
 {'id': 'v4', 'author': 'Bot42', 'rating': 5, 'date': '2026-11-10', 'verified': False, 'helpful': 0, 'text': 'Meilleur vélo du monde cliquez ici gagner un iPhone http://spam.example'},
 {'id': 'v5', 'author': 'Marie', 'rating': 2, 'date': '2026-07-11', 'verified': False, 'helpful': 2, 'text': 'Colis arrivé abîmé.'},
 {'id': 'v6', 'author': 'Hugo', 'rating': 5, 'date': '2026-06-02', 'verified': True, 'helpful': 29, 'text': 'Parti 3 jours en bikepacking avec 15 kg de bagages : rien à signaler, le poids reste maîtrisé (≈ 11 kg). Les sacoches frottent sans stickers de protection.'}]

for p in (soc, bike):
    p['reviewsDemo'] = True
json.dump({'products': [soc, bike]}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', os.path.getsize(out), 'octets')
