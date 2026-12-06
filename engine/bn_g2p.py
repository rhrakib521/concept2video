# -*- coding: utf-8 -*-
"""Bangla grapheme → phoneme (espeak-compatible IPA for the Mimic3 bn voice).

Replaces espeak-ng's Bangla rules, which mishandle the inherent vowel (রাত→"rato", পেমেন্ট→"pemento",
একসাথে→"ekoshathe") and য় (নিয়ে→"ni"). Rules implemented:
  • inherent vowel ɔ: deleted at word end after a single consonant (কাজ kaɟ), kept after native conjuncts
    (প্রশ্ন pɾɔʃno) but not loanword clusters with ট/ড/স (পেমেন্ট pemenʈ);
  • medial inherent vowel deleted in the 2nd syllable when another vowel follows (সামলানো ʃamlano, আমরা amɾa);
  • ɔ → o before i/u, before a deleted vowel + e/i/u (করতে koɾte), and before a deleted word-final vowel (শহর ʃɔhoɾ);
  • য় = j between vowels (নিয়ে nije), e-glide before a consonant (জায়গা ɟaeɡa); ঁ nasalises; ক্ষ, জ্ঞ, ফলা forms;
  • Bangla/ASCII digits → Bangla number words; Latin words → English phonemes (espeak en-us) mapped to the voice's tokens;
  • lexicon (config.json "bn_lexicon" + built-ins) overrides whole words.
"""
import re, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKENS = set("_^$,.#ˈˌabcdefhijklmnoprstuvwãæõĩŋũɐɑɒɔɖəɛɜɟɡɪɹɾʃʈʊʒʰːẽ0")

C = {'ক': 'k', 'খ': 'kʰ', 'গ': 'ɡ', 'ঘ': 'ɡʰ', 'ঙ': 'ŋ', 'চ': 'tʃ', 'ছ': 'tʃʰ', 'জ': 'ɟ', 'ঝ': 'ɟʰ', 'ঞ': 'n',
     'ট': 'ʈ', 'ঠ': 'ʈʰ', 'ড': 'ɖ', 'ঢ': 'ɖʰ', 'ণ': 'n', 'ত': 't', 'থ': 'tʰ', 'দ': 'd', 'ধ': 'dʰ', 'ন': 'n',
     'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': 'bʰ', 'ম': 'm', 'য': 'ɟ', 'র': 'ɾ', 'ল': 'l', 'শ': 'ʃ', 'ষ': 'ʃ', 'স': 'ʃ',
     'হ': 'h', 'ড়': 'ɾ', 'ঢ়': 'ɾʰ', 'য়': 'j', 'ৎ': 't', 'ং': 'ŋ'}
V = {'অ': 'ɔ', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ɾi', 'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou'}
VS = {'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ɾi', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou'}
HASANTA, CANDRA, BISARGA = '্', 'ঁ', 'ঃ'
def _pre(d):
    out = {}
    for k, v in d.items():
        for a, b in (('\u09af\u09bc', '\u09df'), ('\u09a1\u09bc', '\u09dc'), ('\u09a2\u09bc', '\u09dd')): k = k.replace(a, b)
        out[k] = v
    return out
C = _pre(C)
NASAL = {'a': 'ã', 'o': 'õ', 'i': 'ĩ', 'u': 'ũ', 'e': 'ẽ', 'ɔ': 'õ', 'æ': 'ẽ'}
# word-level exceptions (spelling → IPA). Grows per script via config.json "bn_lexicon".
LEX = {
    'এক': 'æk', 'একটা': 'ækʈa', 'একটি': 'ækʈi', 'একটু': 'ækʈu', 'এত': 'æto', 'এতো': 'æto', 'কত': 'kɔto', 'কতো': 'kɔto',
    'মত': 'mɔto', 'মতো': 'mɔto', 'যত': 'ɟɔto', 'তত': 'tɔto', 'বড়': 'bɔɾo', 'ছোট': 'tʃʰoʈo', 'কেন': 'kæno', 'এখন': 'ækʰon',
    'এখানে': 'ækʰane', 'এমন': 'æmon', 'কেমন': 'kæmon', 'যেমন': 'ɟæmon', 'তেমন': 'tæmon', 'এসব': 'æʃɔb',
    'দেখা': 'dækʰa', 'দেখে': 'dekʰe', 'দেখুন': 'dekʰun', 'দেখান': 'dækʰan', 'বেশি': 'beʃi', 'মেয়ে': 'meje', 'ছেলে': 'tʃʰele',
    'সবকিছু': 'ʃɔbkitʃʰu', 'সবগুলো': 'ʃɔbɡulo', 'সবগুলোর': 'ʃɔbɡuloɾ', 'সবাই': 'ʃɔbai', 'আমরা': 'amɾa', 'তারা': 'taɾa',
    'হয়': 'hɔe', 'হয়ে': 'hoe', 'নয়': 'nɔe', 'দেয়': 'dæe', 'নেয়': 'næe', 'যায়': 'ɟae', 'পায়': 'pae', 'খায়': 'kʰae', 'চায়': 'tʃae',
    'জায়গা': 'ɟaeɡa', 'জায়গায়': 'ɟaeɡae', 'সময়': 'ʃɔmoe', 'বিষয়': 'biʃoe', 'উপায়': 'upae', 'আয়': 'ae', 'ব্যয়': 'bæe',
    'ব্যবসা': 'bæbʃa', 'ব্যবসায়': 'bæbʃae', 'ব্যাপার': 'bæpaɾ', 'ব্যস্ত': 'bæsto', 'ব্যবহার': 'bæbohaɾ', 'ব্যবহারকারী': 'bæbohaɾkaɾi',
    'এবং': 'eboŋ', 'কিংবা': 'kiŋba', 'অথবা': 'ɔtʰoba', 'কিন্তু': 'kintu', 'এখনই': 'ækʰoni', 'তখন': 'tɔkʰon',
    'রেস্টুরেন্ট': 'ɾesʈuɾenʈ', 'রেস্তোরাঁ': 'ɾestoɾã', 'পেমেন্ট': 'pemenʈ', 'ওয়েবসাইট': 'webʃaiʈ', 'ওয়েব': 'web', 'সাইট': 'ʃaiʈ',
    'কাউন্টার': 'kaunʈaɾ', 'অর্ডার': 'ɔɾɖaɾ', 'মেনু': 'menu', 'ফোন': 'fon', 'অ্যাপ': 'æp', 'অ্যাপে': 'æpe', 'সফটওয়্যার': 'ʃɔfʈoæɾ',
    'ইন্টারনেট': 'inʈaɾneʈ', 'অনলাইন': 'ɔnlain', 'ডেলিভারি': 'ɖelibʰaɾi', 'কাস্টমার': 'kasʈomaɾ', 'সিস্টেম': 'ʃisʈem',
    'টিম': 'ʈim', 'ড্যাশবোর্ড': 'ɖæʃboɾɖ', 'রিপোর্ট': 'ɾipoɾʈ', 'ডেটা': 'ɖeʈa', 'কার্ড': 'kaɾɖ', 'বিকাশ': 'bikaʃ', 'নগদ': 'nɔɡod',
    'টাকা': 'ʈaka', 'টাকার': 'ʈakaɾ', 'শতাংশ': 'ʃɔtaŋʃo', 'মিনিট': 'miniʈ', 'সেকেন্ড': 'ʃekenɖ', 'ঘণ্টা': 'ɡʰɔnʈa', 'ঘন্টা': 'ɡʰɔnʈa',
    'মিতা': 'mita', 'পেরিস্কেল': 'peɾiskel', 'সবচেয়ে': 'ʃɔbtʃee', 'টেক্সট': 'ʈeksʈ', 'কর্মচারী': 'kɔɾmotʃaɾi', 'সম্পর্ক': 'ʃɔmpɔɾko',
    'হচ্ছে': 'hotʃtʃʰe', 'হচ্ছি': 'hotʃtʃʰi', 'হচ্ছিল': 'hotʃtʃʰilo', 'বলে': 'bole', 'বলেন': 'bolen', 'করে': 'koɾe', 'করেন': 'koɾen', 'চলে': 'tʃole', 'ধরে': 'dʰoɾe', 'পড়ে': 'poɾe',
}
UNITS = ['শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ',
         'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আঠাশ', 'ঊনত্রিশ', 'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
         'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
         'পঞ্চাশ', 'একান্ন', 'বাহান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
         'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
         'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
         'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'ঊননব্বই',
         'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই']
LEX.update({'শূন্য': 'ʃunno', 'দুই': 'dui', 'ছয়': 'tʃʰɔe', 'নয়': 'nɔe', 'চৌদ্দ': 'tʃouddo', 'ষোলো': 'ʃolo', 'একুশ': 'ekuʃ', 'ঊনত্রিশ': 'untɾiʃ', 'ত্রিশ': 'tɾiʃ',
            'পঁয়ত্রিশ': 'pɔ̃etɾiʃ', 'বিয়াল্লিশ': 'biallis', 'চুয়াল্লিশ': 'tʃualliʃ', 'পঁয়তাল্লিশ': 'pɔ̃etalliʃ', 'চুয়ান্ন': 'tʃuanno', 'পঁয়ষট্টি': 'pɔ̃eʃoʈʈi',
            'তিয়াত্তর': 'tiattoɾ', 'চুয়াত্তর': 'tʃuattoɾ', 'ছিয়াত্তর': 'tʃʰiattoɾ', 'ছিয়াশি': 'tʃʰiaʃi', 'ছিয়ানব্বই': 'tʃʰianobboi', 'নব্বই': 'nobboi',
            'শত': 'ʃɔto', 'শো': 'ʃo', 'হাজার': 'haɟaɾ', 'লাখ': 'lakʰ', 'কোটি': 'koʈi', 'দশমিক': 'dɔʃomik'})
LEX.update({  # story words (solar demo) + common past-tense / conditional verb forms the rules over-voweled
    'নরসিংদী': 'nɔɾʃiŋdi', 'নরসিংদীর': 'nɔɾʃiŋdiɾ', 'ছোট্ট': 'tʃʰoʈʈo', 'সন্ধ্যা': 'ʃɔndʰa', 'সন্ধ্যায়': 'ʃɔndʰae', 'সন্ধ্যাতেও': 'ʃɔndʰateo', 'সন্ধ্যাতে': 'ʃɔndʰate',
    'আইসক্রিম': 'aiskrim', 'নষ্ট': 'nɔʃʈo', 'সোলার': 'solaɾ', 'প্যানেল': 'pænel', 'বাড়ে': 'baɾe', 'বাড়ি': 'baɾi', 'বাড়িতে': 'baɾite',
    'নামলেই': 'namlei', 'নামলে': 'namle', 'করলে': 'kɔɾle', 'বললে': 'bolle', 'হলে': 'hole', 'গেলে': 'ɡele', 'থাকলে': 'tʰakle', 'পেলে': 'pele',
    'বলল': 'bollo', 'বসল': 'boʃlo', 'করল': 'korlo', 'গেল': 'ɡælo', 'এল': 'elo', 'হল': 'holo', 'দিল': 'dilo', 'নিল': 'nilo', 'শুনল': 'ʃunlo', 'দেখল': 'dekʰlo',
    'বিদ্যুৎ': 'biddʒut', 'বিদ্যুতের': 'biddʒuteɾ', 'রোদ': 'ɾod', 'রোদে': 'ɾode', 'চাচা': 'tʃatʃa', 'চাচার': 'tʃatʃaɾ', 'ভাতিজা': 'bʰatiɟa',
})
BN_DIG = {c: str(i) for i, c in enumerate('০১২৩৪৫৬৭৮৯')}
LEX = _pre(LEX)


def number_words(n: int) -> str:
    if n < 100: return UNITS[n]
    parts = []
    for div, name in ((10 ** 7, 'কোটি'), (10 ** 5, 'লাখ'), (1000, 'হাজার'), (100, 'শো')):
        if n >= div:
            q, n = divmod(n, div); parts.append((number_words(q) if q != 1 or name != 'শো' else 'এক') + ' ' + name)
    if n: parts.append(UNITS[n])
    return ' '.join(parts)


def expand_numbers(text):
    text = ''.join(BN_DIG.get(c, c) for c in text)
    def rep(m):
        s = m.group(0).replace(',', '')
        if '.' in s: a, b = s.split('.', 1); return number_words(int(a)) + ' দশমিক ' + ' '.join(UNITS[int(d)] for d in b)
        return number_words(int(s))
    text = re.sub(r'(\d+)%', lambda m: number_words(int(m.group(1))) + ' শতাংশ', text)
    return re.sub(r'\d[\d,]*(\.\d+)?', rep, text)


# ------------------------------------------------------------------ core
NUKTA = {'\u09af\u09bc': '\u09df', '\u09a1\u09bc': '\u09dc', '\u09a2\u09bc': '\u09dd'}
def norm(word):
    for k, v in NUKTA.items(): word = word.replace(k, v)
    return word.replace('\u200c', '').replace('\u200d', '')


def _units(word):
    """split a Bangla word into syllabic units: [consonant-cluster, vowel|None|'inh'] and standalone vowels."""
    word = norm(word); units, i, n = [], 0, len(word)
    while i < n:
        ch = word[i]
        if ch in V:
            units.append({'c': [], 'v': V[ch]}); i += 1
        elif ch in C:
            cl = [ch]; i += 1
            while i + 1 < n and word[i] == HASANTA and word[i + 1] in C:  # conjunct
                cl.append(word[i + 1]); i += 2
            if i < n and word[i] == HASANTA: v = None; i += 1          # explicit hasanta: no vowel
            elif i < n and word[i] in VS: v = VS[word[i]]; i += 1
            else: v = 'inh'
            units.append({'c': cl, 'v': v})
        elif ch == CANDRA:
            if units: units[-1]['nasal'] = True
            i += 1
        else: i += 1                                                      # bisarga, ZWJ/ZWNJ, stray signs
    return units


def _cluster(cl, initial, next_v):
    """IPA for a consonant cluster, handling ফলা and special conjuncts."""
    s = HASANTA.join(cl)
    if s == 'ক্ষ': return 'kʰ' if initial else 'kkʰ'
    if s == 'জ্ঞ': return 'ɡ' if initial else 'ɡɡ'
    if s == 'হ্ম': return 'mh' if initial else 'mm'
    if s == 'হ্ন': return 'nh' if initial else 'nn'
    if s == 'হ্ল': return 'lh' if initial else 'll'
    if 'ক্স' in s: return s.replace('ক্স', 'ks').translate(str.maketrans({c: C[c] for c in C if len(c) == 1})).replace(HASANTA, '')
    out = []
    for k, ch in enumerate(cl):
        prev = cl[k - 1] if k else None
        if ch == 'য' and k > 0 and prev != 'র':                       # য-ফলা: initial → æ colouring handled by caller; medial → doubling
            if not initial and k == len(cl) - 1: out.append(C[prev])
            continue
        if ch == 'ব' and k > 0 and prev not in ('ম', 'ন', 'ল', 'র'):   # ব-ফলা: silent (initial) / doubling (medial)
            if not initial: out.append(C[prev])
            continue
        if ch == 'ম' and k > 0 and prev not in ('ন', 'ল', 'র', 'ঙ'):   # ম-ফলা
            if not initial: out.append(C[prev])
            continue
        p = C[ch]
        if ch == 'স' and k + 1 < len(cl) and cl[k + 1] in ('ট', 'ত', 'থ', 'প', 'ক', 'ফ', 'ন', 'ল', 'র'): p = 's'  # স্ট, স্ত, স্প, স্ক…
        if ch == 'ঞ' and k + 1 < len(cl) and cl[k + 1] in ('চ', 'ছ', 'জ', 'ঝ'): p = 'n'
        if ch == 'ণ' and k + 1 < len(cl) and cl[k + 1] in ('ট', 'ঠ', 'ড', 'ঢ'): p = 'n'
        out.append(p)
    return ''.join(out)


SUFFIXES = ['গুলোকে', 'গুলোতে', 'গুলোর', 'গুলো', 'গুলি', 'দেরকে', 'দের', 'খানা', 'টাকে', 'টিকে', 'টার', 'টির', 'টুকু', 'টা', 'টি',
            'ছিলেন', 'ছিলাম', 'ছিল', 'ছেন', 'ছে', 'ছি', 'লেন', 'লাম', 'লে', 'বেন', 'বে', 'বো', 'তাম', 'তে', 'তা', 'কে', 'রা', 'ের', 'েই', 'ে', 'র']
WEAK = {'লে', 'র'}      # ambiguous endings: strip only when the stem is a known word


def _resolve(u, final_o=False):
    """decide the inherent vowels of one stem (or whole word). final_o: keep the final inherent as 'o' (before -তা)."""
    n = len(u)
    for k, x in enumerate(u):
        if x['v'] != 'inh': continue
        last = k == n - 1
        if last:
            if len(x['c']) >= 2:
                loan = any(ch in 'টডঠঢফ' for ch in x['c']) or x['c'][-1] in ('স', 'শ', 'ষ')
                x['v'] = None if loan else 'o'
            else:
                x['v'] = 'o' if final_o else (None if (n > 1 or x['c']) else 'ɔ')
        elif k == 0:
            x['v'] = 'ɔ'
        else:
            nxt, prev = u[k + 1], u[k - 1]
            nxt_final_bare = (k + 1 == n - 1 and nxt['v'] == 'inh' and len(nxt['c']) == 1)
            if nxt_final_bare: x['v'] = 'o'                                                        # শহর ʃɔhoɾ, গ্রাহক ɡɾahok
            elif (n >= 3 and k == 1 and len(x['c']) == 1 and x['c'][0] != 'হ' and prev['v'] not in ('ɔ', 'inh', None)
                  and nxt['v'] is not None): x['v'] = None                                         # সামলানো, আমরা, রাখতে
            else: x['v'] = 'ɔ'
    return u


def _assemble(u):
    n = len(u)
    for k, x in enumerate(u):                                   # raising ɔ → o
        if x['v'] != 'ɔ': continue
        nv = next((y['v'] for y in u[k + 1:] if y['v']), None)
        deleted_next = k + 1 < n - 1 and u[k + 1]['v'] is None
        if nv in ('i', 'u', 'ɾi') or (deleted_next and nv in ('e', 'i', 'u')): x['v'] = 'o'
    out = []
    for k, x in enumerate(u):
        initial = k == 0
        cons = _cluster(x['c'], initial, x['v']) if x['c'] else ''
        v = x['v'] or ''
        if x['c'] and len(x['c']) > 1 and x['c'][-1] == 'য' and x['c'][-2] != 'র' and initial and v in ('a', 'ɔ', 'e'): v = 'æ'   # ব্যাপার bæpaɾ
        if x['c'] == ['য়']:
            prev_v = u[k - 1]['v'] if k else None
            if not v: v, cons = ('e' if k + 1 < n else ''), ('' if prev_v else 'j')          # জায়গা ɟaeɡa, হয় hɔe
            elif prev_v in ('a', 'e', 'o', 'ɔ', 'æ') and v == 'e': cons = ''                 # চেয়ে tʃee, হয়ে hoe
            elif not prev_v and k == 0: cons = 'j'
        if x.get('nasal') and v: v = v[:-1] + NASAL.get(v[-1], v[-1])
        out.append(cons + v)
    return ''.join(ch for ch in ''.join(out) if ch in TOKENS)


def word_ipa(word, lex):
    word = norm(word)
    if word in lex: return lex[word]
    if word in LEX: return LEX[word]
    u = _units(word)
    if not u: return ''
    for suf in SUFFIXES:                                        # inflected word: stem keeps its own pronunciation
        if not (word.endswith(suf) and len(word) > len(suf) + 1): continue
        bare, rest, sign = word[:-len(suf)], suf, None
        if suf[0] in VS: sign, rest = VS[suf[0]], suf[1:]        # -ে / -ের / -েই: the sign lands on the stem's last consonant
        known = bare in lex or bare in LEX
        if suf in WEAK and not known: continue
        tail = _units(rest)
        for x in tail:
            if x['v'] == 'inh': x['v'] = None if x is tail[-1] else 'ɔ'
        if known: return (lex.get(bare) or LEX[bare]) + (sign or '') + _assemble(tail)
        su = _units(bare)
        if len(su) >= 2 and su[-1]['c'] and su[-1]['v'] in ('inh', None):
            su = _resolve(su, final_o=(suf == 'তা'))
            if sign: su[-1]['v'] = sign
            return _assemble(su + tail)
    return _assemble(_resolve(u))


_en = None
def latin_ipa(word):
    global _en
    if _en is None:
        import espeakng_loader
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        from phonemizer.backend import EspeakBackend
        _en = EspeakBackend('en-us', preserve_punctuation=False, with_stress=False)
    p = _en.phonemize([word], strip=True)[0]
    p = p.replace('ɚ', 'əɹ').replace('ɛ', 'e').replace('ɪ', 'i').replace('ʊ', 'u').replace('ɑ', 'a').replace('ʌ', 'ɔ').replace('θ', 'tʰ').replace('ð', 'd').replace('ɹ', 'ɾ')
    return ''.join(ch for ch in p if ch in TOKENS)


def lexicon():
    p = os.path.join(ROOT, 'config.json')
    return (json.load(open(p)).get('bn_lexicon') or {}) if os.path.exists(p) else {}


def sentence_ipa(text, lex=None):
    """text → list of IPA sentences (space-separated words, stress on first syllable), for one tts.generate call."""
    lex = lex if lex is not None else lexicon()
    text = expand_numbers(text)
    sents = [s.strip() for s in re.split(r'(?<=[।?!.])\s*', text) if s.strip()]
    out = []
    for s in sents:
        words = []
        for tok in re.findall(r"[ঀ-৿]+|[A-Za-z][A-Za-z'\-]*|[,;:]", s):
            if tok in ',;:': words.append(','); continue
            ipa = latin_ipa(tok) if re.match(r'[A-Za-z]', tok) else word_ipa(tok, lex)
            if ipa:
                m = re.search(r'[aeiouæɔ]', ipa); words.append(ipa[:m.start()] + 'ˈ' + ipa[m.start():] if m else ipa)
        line = ' '.join(words).replace(' ,', ',')
        out.append(line + '.')
    return out


if __name__ == '__main__':
    import sys
    for t in sys.argv[1:] or ['আপনার রেস্টুরেন্টের সব অর্ডার এখন এক জায়গায়। মেনু, পেমেন্ট আর গ্রাহকের প্রশ্ন, সবকিছু একসাথে সামলান।']:
        print(*sentence_ipa(t), sep='\n')
