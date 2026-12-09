'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname, '..', 'quest_script.js'), 'utf8');
const refreshStart = script.indexOf('        const readEligibleQuests =');
const refreshEnd = script.indexOf('        const allQuests = getQuests();', refreshStart);
if (refreshStart < 0 || refreshEnd < 0) throw new Error('Could not locate Orion refresh implementation');
const refreshImplementation = script.slice(refreshStart, refreshEnd);

class MockElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.className = '';
        this.textContent = '';
        this.hidden = false;
        this.open = false;
        this.listeners = new Map();
        this.classes = new Set();
        this.classList = { add: name => this.classes.add(name) };
    }
    addEventListener(type, callback) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type).add(callback);
    }
    removeEventListener(type, callback) {
        this.listeners.get(type)?.delete(callback);
    }
    fire(type) {
        for (const callback of this.listeners.get(type) ?? []) callback({ target: this });
    }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) {
        this.children = children.flatMap(child => child.tagName === '#fragment' ? child.children : [child]);
    }
}

function makeQuest(id, { name = id, completedAt, expiresAt = '2099-01-01T00:00:00Z' } = {}) {
    return {
        id,
        userStatus: completedAt ? { completedAt } : {},
        config: name == null ? {} : { messages: { questName: name }, expiresAt }
    };
}

function createHarness(initialQuests, taskEntries = [], { skipped = [], outcomes = [] } = {}) {
    let quests = [...initialQuests];
    const panel = new MockElement('details');
    panel.hidden = true;
    const heading = new MockElement('summary');
    const list = new MockElement('ul');
    const meta = new MockElement('div');
    const refreshButton = new MockElement('button');
    const elements = new Map([
        ['orion-availability', panel],
        ['orion-availability-title', heading],
        ['orion-availability-list', list],
        ['orion-availability-meta', meta],
        ['orion-refresh', refreshButton]
    ]);
    const document = {
        getElementById: id => elements.get(id) ?? null,
        createElement: tag => new MockElement(tag),
        createDocumentFragment: () => new MockElement('#fragment')
    };
    const tasks = new Map(taskEntries);
    const logs = [];
    let renderCalls = 0;
    const Logger = {
        tasks,
        logsOpen: false,
        log: message => logs.push(message),
        render: () => renderCalls++
    };
    const Tasks = { skipped: new Set(skipped), outcomes: new Map(outcomes) };
    const RUNTIME = { running: true, cleanups: new Set() };
    let timerCallback;
    let timerDelay;
    const clearedTimers = [];
    const factory = new Function(
        'getQuests', 'notExpired', 'Tasks', 'CONST', 'Logger', 'RUNTIME',
        'document', 'setInterval', 'clearInterval',
        refreshImplementation + '\nreturn { manualRefresh: manualRefresh, checkForNewQuests: checkForNewQuests };'
    );
    const refresh = factory(
        () => quests,
        q => !q.config?.expiresAt || new Date(q.config.expiresAt).getTime() > Date.now(),
        Tasks, { ID: 'internal-quest' }, Logger, RUNTIME, document,
        (callback, delay) => { timerCallback = callback; timerDelay = delay; return 'refresh-timer'; },
        id => clearedTimers.push(id)
    );
    return {
        refresh,
        setQuests: value => { quests = [...value]; },
        addQuest: q => quests.push(q),
        panel, heading, list, meta, refreshButton, tasks, logs, Logger, RUNTIME,
        get timerCallback() { return timerCallback; },
        get timerDelay() { return timerDelay; },
        clearedTimers,
        get renderCalls() { return renderCalls; }
    };
}

function rows(harness) {
    return harness.list.children
        .filter(row => row.tagName === 'li' && row.className !== 'availability-empty')
        .map(row => ({ name: row.children[0]?.textContent, status: row.children[1]?.textContent }));
}

test('manual refresh executes callback, shows failed incomplete quests, and preserves active cards', () => {
    const quests = [
        makeQuest('winds', { name: 'Where Winds Meet Anniversary' }),
        makeQuest('marathon', { name: 'Marathon Open Play Week' }),
        makeQuest('osrs', { name: 'Old School RuneScape', completedAt: '2026-12-09T08:00:00Z' }),
        makeQuest('werwulf', { name: 'Werwulf' }),
        makeQuest('dune', { name: 'Dune: Part Three' }),
        makeQuest('expired', { name: 'Expired Quest', expiresAt: '2000-01-01T00:00:00Z' })
    ];
    const h = createHarness(quests, [
        ['winds', { status: 'RUNNING', cur: 50, max: 100 }],
        ['marathon', { status: 'RUNNING', cur: 30, max: 100 }],
        ['osrs', { status: 'CLAIMED', done: true, cur: 100, max: 100 }]
    ], {
        skipped: ['werwulf', 'dune'],
        outcomes: [['osrs', 'completed'], ['werwulf', 'failed'], ['dune', 'failed']]
    });

    assert.doesNotThrow(() => h.refreshButton.fire('click'));
    assert.equal(h.panel.hidden, false);
    assert.equal(h.panel.open, true);
    assert.equal(h.heading.textContent, 'Available quests (2)');
    assert.deepEqual(rows(h), [
        { name: 'Werwulf', status: 'Failed · manual completion required' },
        { name: 'Dune: Part Three', status: 'Failed · manual completion required' }
    ]);
    assert.equal(h.tasks.get('winds').cur, 50);
    assert.equal(h.tasks.get('marathon').cur, 30);
    assert.equal(h.renderCalls, 0);
    assert.equal(h.logs.length, 1);
    assert.match(h.logs[0], /No server request/);
});

test('repeated manual refresh is idempotent and works with console open or closed', () => {
    const h = createHarness([makeQuest('one', { name: 'Incomplete' })]);
    for (const open of [false, true, false]) {
        h.Logger.logsOpen = open;
        assert.doesNotThrow(() => h.refreshButton.fire('click'));
        assert.equal(rows(h).length, 1);
        assert.equal(h.heading.textContent, 'Available quests (1)');
    }
    assert.equal(h.logs.length, 3);
});

test('automatic callback keeps four-hour cadence and announces only newly eligible quests', () => {
    const h = createHarness([makeQuest('known', { name: 'Known quest' })]);
    assert.equal(h.timerDelay, 4 * 60 * 60 * 1000);
    h.refreshButton.fire('click');
    h.logs.length = 0;
    h.addQuest(makeQuest('new', { name: 'New quest' }));
    assert.doesNotThrow(() => h.timerCallback());
    assert.equal(h.panel.open, true);
    assert.equal(h.heading.textContent, 'Available quests (2)');
    assert.deepEqual(rows(h).map(row => row.name), ['Known quest', 'New quest']);
    assert.equal(h.logs.length, 1);
    assert.match(h.logs[0], /1 newly available quest/);
    assert.doesNotThrow(() => h.timerCallback());
    assert.equal(h.logs.length, 1);
});

test('empty store and missing quest metadata render graceful fallback states', () => {
    const empty = createHarness([]);
    assert.doesNotThrow(() => empty.refreshButton.fire('click'));
    assert.equal(empty.list.children[0].textContent, 'Quest list is empty in this local snapshot.');

    const missing = createHarness([makeQuest('fallback-id', { name: null })]);
    assert.doesNotThrow(() => missing.refreshButton.fire('click'));
    assert.deepEqual(rows(missing), [{ name: 'fallback-id', status: 'Available' }]);
});

test('cleanup clears automatic timer and removes the manual listener', () => {
    const h = createHarness([makeQuest('one')]);
    const cleanup = [...h.RUNTIME.cleanups][0];
    assert.equal(h.refreshButton.listeners.get('click').size, 1);
    cleanup();
    assert.deepEqual(h.clearedTimers, ['refresh-timer']);
    assert.equal(h.refreshButton.listeners.get('click').size, 0);
    const logCount = h.logs.length;
    h.refreshButton.fire('click');
    assert.equal(h.logs.length, logCount);
});
