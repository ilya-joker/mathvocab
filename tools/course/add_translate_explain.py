# -*- coding: utf-8 -*-
"""1.9.0: пояснения «почему так» к заданиям «Переведите» в уроках недель 1–3.
Запуск: python tools/course/add_translate_explain.py  (правит static/course/w01a, w02a, w03a.json)"""
import json, os

EXPLAIN = {
 'w01a': [
  'understand — глагол состояния: I don\'t understand (не I\'m not understanding). После what в середине предложения — прямой порядок слов: what you mean, а не what do you mean.',
  'Обычно → Present Simple (I usually teach), на этой неделе, временно → Present Continuous (I\'m working). «По утрам / по вечерам» — in the mornings / in the evenings. this week = на этой неделе; this weekend = в эти выходные — другой смысл.',
  'Цена → How much does it cost? или How much is it? cost — обычный глагол, поэтому нужен does.',
  '«Мне кажется» = I think / It seems to me — это мнение, поэтому Present Simple (не I\'m thinking). think = считать — глагол состояния.',
  'Сейчас, в этот момент → Present Continuous: are solving. «У доски» — at the board. «Решать задачу» — solve a problem.',
  '«Вечно…» с раздражением → always + Present Continuous: She\'s always losing her keys!',
  'Вопрос с Do you know…, а дальше — прямой порядок: where he lives (не where does he live). he → lives с -s.',
  'think about/of + -ing = обдумывать — это процесс, поэтому можно Continuous: I\'m thinking about changing… «Сменить работу» — change jobs (во мн. числе: одну на другую) или change my job. work — работа вообще (неисчисляемое), поэтому change work не говорят.',
 ],
 'w02a': [
  'Живу до сих пор, «уже 10 лет» → Present Perfect (Continuous) + for: I have lived / have been living… for ten years. Не I live here ten years.',
  'yesterday — конкретное прошлое → Past Simple: I saw. Present Perfect с yesterday не используется.',
  '«Как давно» и действие продолжается → How long have you been + -ing…? Не How long do you study.',
  'already, результат важен сейчас → Present Perfect: We have already covered/done this topic. «Пройти тему» — cover / do / study a topic, не pass.',
  'since 2015 и продолжается сейчас → Present Perfect (Continuous): He has been teaching since 2015. Не He teaches since 2015.',
  'Весь вечер и ещё не закончил → Present Perfect Continuous: I have been checking/marking… all evening.',
  'When…? спрашивает о конкретном моменте → Past Simple: When did you start? (не When have you started).',
  'Опыт за жизнь → Present Perfect: I have never been to London. been to = побывал (и вернулся).',
 ],
 'w03a': [
  'Короткое событие (вошёл) → Past Simple; процесс, который уже шёл (решали) → Past Continuous: were solving.',
  'Проверил РАНЬШЕ, чем начался урок → Past Perfect: had already checked. Начало урока — Past Simple.',
  'Устал из-за долгого действия ДО этого момента → Past Perfect Continuous: had been explaining… all day.',
  'While + процесс → Past Continuous (was waiting), короткое событие → Past Simple (started to rain / started raining).',
  '«До того урока никогда» — опыт до момента в прошлом → Past Perfect: had never seen. «Такой умный» — such a clever/smart student.',
  'Действия по порядку, одно за другим → везде Past Simple: opened, found, started.',
  'Поезд ушёл раньше нашего прихода → Past Perfect: it had left; приход — Past Simple: we arrived. «Опоздать на поезд» — miss the train.',
  'Писали уже полчаса к моменту, когда… → Past Perfect Continuous: had been writing… for half an hour; событие — went out/off.',
 ],
}

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    for lid, texts in EXPLAIN.items():
        f = os.path.join(root, 'static', 'course', lid + '.json')
        L = json.load(open(f, encoding='utf-8'))
        st = [s for s in L['steps'] if s['type'] == 'translate'][0]
        assert len(st['items']) == len(texts), lid
        for it, e in zip(st['items'], texts):
            it['explain'] = e
        json.dump(L, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        print(lid, 'ok')
