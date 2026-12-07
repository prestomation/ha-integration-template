import { describe, expect, it } from 'vitest';
import { blank, scan, stringCommands } from './destructive-scan-lib.js';

const file = (source, name = 'panel-x.ts') => [{ name, source }];

describe('the destructive-action scanner', () => {
  it('flags a delete that runs at once', () => {
    const { violations } = scan(
      file(`
        async function deleteThing(p) { await api.deleteTask(p, 1); }
        function wire(p) { btn.addEventListener('click', () => void deleteThing(p)); }
      `),
    );
    expect(violations.map((v) => v.key)).toEqual(['panel-x.ts::wire::deleteThing']);
  });

  it('accepts a delete inside confirmDestructive', () => {
    const { violations } = scan(
      file(`
        async function deleteThing(p) { await api.deleteTask(p, 1); }
        function wire(p) {
          btn.addEventListener('click', () =>
            confirmDestructive({ title: 'x', onConfirm: () => void deleteThing(p) }));
        }
      `),
    );
    expect(violations).toEqual([]);
  });

  it('flags a bare remove or discard, on a method of this or of the api', () => {
    const { violations } = scan([
      { name: 'api.ts', source: 'class A { async remove(id) {} async discard(id) {} }' },
      ...file(`
        class P {
          wire() { this._api.remove(1); this._api!.discard(2); }
        }
      `),
    ]);
    expect(violations.map((v) => v.callee)).toEqual(['remove', 'discard']);
  });

  it('finds an exported arrow function of api.ts, with an expression body too', () => {
    const { violations } = scan([
      {
        name: 'api.ts',
        source: 'export const deleteItem = (h, id) => h.callWS({ id });\n' +
          'export const removeAll = async (h): Promise<void> => { await h.callWS({}); };',
      },
      ...file(`function wire(h) { deleteItem(h, 1); removeAll(h); }`),
    ]);
    expect(violations.map((v) => v.callee)).toEqual(['deleteItem', 'removeAll']);
  });

  it('finds a named arrow function with an expression body in any file', () => {
    const { violations } = scan(
      file(`
        const _removeRow = (id) => this._api.remove(id);
        function wire() { _removeRow(1); }
      `),
    );
    expect(violations.map((v) => v.key)).toEqual(['panel-x.ts::wire::_removeRow']);
  });

  it('flags the panel method of a delete button', () => {
    const { violations } = scan(
      file(`
        class P {
          private async _delete(id) { await this._api!.remove(id); }
          wire() { el.addEventListener('click', () => void this._delete(1)); }
        }
      `),
    );
    expect(violations.map((v) => v.key)).toEqual(['panel-x.ts::wire::_delete']);
  });

  it('does not take a call before the confirmation for one inside it', () => {
    const { violations } = scan(
      file(`
        function deleteThing() {}
        function wire() {
          deleteThing();
          confirmDestructive({ title: 't', onConfirm: () => {} });
        }
      `),
    );
    expect(violations).toHaveLength(1);
  });

  it('lets a destructive function call another one: the outer call is checked', () => {
    const { violations } = scan(
      file(`
        function deleteInner() {}
        function deleteOuter() { deleteInner(); }
        function wire() { deleteOuter(); }
      `),
    );
    expect(violations.map((v) => v.callee)).toEqual(['deleteOuter']);
  });

  it('honours an allowlist entry, and reports one that nothing needs', () => {
    const src = file(`
      function removeDraft() {}
      function wire() { removeDraft(); }
    `);
    const key = 'panel-x.ts::wire::removeDraft';
    expect(scan(src, { [key]: 'why' }).violations).toEqual([]);
    expect(scan(src, { [key]: 'why', 'panel-x.ts::gone::removeDraft': 'x' }).stale).toEqual([
      'panel-x.ts::gone::removeDraft',
    ]);
  });

  it('ignores the platform: a Set or a node with the same verb', () => {
    const { violations } = scan(
      file(`
        function removeThing() {}
        function wire(set, el) { set.delete(1); el.remove(); items.removeThing(); }
      `),
    );
    expect(violations).toEqual([]);
  });

  it('ignores a name in a comment or a string', () => {
    const { violations } = scan(
      file(`
        function deleteThing() {}
        // deleteThing() runs here
        const s = 'deleteThing()';
        /* deleteThing(1) */
      `),
    );
    expect(violations).toEqual([]);
  });

  it('keeps offsets when it blanks text', () => {
    const src = "const a = 'x(';\n// c )\nfoo();";
    expect(blank(src)).toHaveLength(src.length);
    expect(blank(src).split('\n')).toHaveLength(3);
  });
});

describe('the string-command check', () => {
  const panel = (source) => [{ name: 'panel.ts', source }];

  it('flags a websocket command and a service name outside api.ts', () => {
    expect(stringCommands(panel(`hass.callWS({ type: 'example_integration/delete' })`))).toEqual([
      'panel.ts',
    ]);
    expect(stringCommands(panel(`hass.callWS({ type: "example_integration/remove_all" })`))).toEqual([
      'panel.ts',
    ]);
    expect(stringCommands(panel(`hass.callService('example_integration', 'delete_item', {})`))).toEqual(
      ['panel.ts'],
    );
    expect(stringCommands(panel('x(`example_integration/discard`)'))).toEqual(['panel.ts']);
  });

  it('allows the same strings in api.ts and ignores a word that only starts like one', () => {
    const api = [{ name: 'api.ts', source: `x('example_integration/delete')` }];
    expect(stringCommands(api)).toEqual([]);
    expect(stringCommands(panel(`x('example_integration/clearance')`))).toEqual([]);
    expect(stringCommands(panel(`x('example_integration/add')`))).toEqual([]);
    expect(stringCommands(panel(`x('example_integration', 'add_item')`))).toEqual([]);
  });

  it('ignores a name in a comment', () => {
    expect(stringCommands(panel(`// 'example_integration/delete'\n/* "example_integration/remove" */`))).toEqual([]);
    expect(stringCommands(panel(`// note\nx('example_integration/delete')`))).toEqual(['panel.ts']);
  });

  it('reads another domain after a rename', () => {
    expect(stringCommands(panel(`x('other/delete')`), 'other')).toEqual(['panel.ts']);
  });
});
