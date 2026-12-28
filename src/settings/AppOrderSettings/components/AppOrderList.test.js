
import {
  act,
  cleanup,
  render,
} from '@folio/jest-config-stripes/testing-library/react';
import { useIntl } from 'react-intl';
import { AppOrderList, dragEndHandler, getAnnouncementMessages } from './AppOrderList';
import Harness from '../../../../test/jest/helpers/Harness';

// wrap the real DndContext so tests can capture its props (e.g. onDragEnd) and
// invoke them the way dnd-kit would after a drag completes.
let dndProps;
jest.mock('@dnd-kit/core', () => {
  const actual = jest.requireActual('@dnd-kit/core');
  return {
    ...actual,
    DndContext: (props) => {
      dndProps = props;
      return <actual.DndContext {...props} />;
    },
  };
});

const testSingleApp = [{
  active: false,
  description: 'FOLIO settings',
  displayName: 'stripes-core.settings',
  href: '/settings',
  iconData: {
    alt: 'Tenant Settings',
    src: '',
    title: 'Settings',
  },
  id: 'clickable-settings',
  name: 'settings',
  route: '/settings',
}];

const singleTestItem = [{ name: 'settings' }];

const AppListRenderer = (props) => {
  return (
    <Harness>
      <AppOrderList {...props} />
    </Harness>
  );
};

describe('AppOrderList', () => {
  let rendered;

  beforeEach(async () => {
    rendered = render(<AppListRenderer apps={testSingleApp} items={singleTestItem} itemToString={(item) => item.name} />);
  });

  it('renders', () => {
    expect(rendered.getByRole('list')).toBeInTheDocument();
  });

  it('renders the list item', () => {
    expect(rendered.getByRole('listitem')).toBeInTheDocument();
  });

  afterEach(() => {
    cleanup();
  });

  // dragEndHandler will move the dragged 'active' object to the array position of the
  // 'over' object.
  describe('dragEndHandler', () => {
    const expected = [{ name: 'next' }, { name: 'this' }, { name: 'last' }];

    // let items = [{ name: 'this' }, { name: 'next' }, { name: 'last' }];
    let state = [{ name: 'this' }, { name: 'next' }, { name: 'last' }];
    const setItems = (newItem) => { state = newItem; };
    const itemToString = (item) => item.name;

    it('changes the order of the initial array', () => {
      dragEndHandler(
        { active: { id: 'this' }, over: { id: 'next' } },
        state,
        setItems,
        itemToString
      );
      expect(state).toEqual(expected);
    });
  });
});

describe('getAnnouncements', () => {
  const Component = ({ handler }) => {
    const { formatMessage } = useIntl();
    const draggable = ['this', 'next', 'last'];

    const messages = getAnnouncementMessages(draggable, formatMessage);
    const args = { active: 'next', over: 'last' };

    return <span>{messages[handler](args)}</span>;
  };

  const AnnouncementsComponent = (props) => (
    <Harness>
      <Component {...props} />
    </Harness>
  );

  let result;

  it('returns the proper message for DragStart', () => {
    result = render(<AnnouncementsComponent handler="onDragStart" />);
    expect(result.getByText('ui-myprofile.draggableList.announcements.dragStart')).toBeInTheDocument();
  });

  it('returns the proper message for onDragCancel', () => {
    result = render(<AnnouncementsComponent handler="onDragCancel" />);
    expect(result.getByText('ui-myprofile.draggableList.announcements.dragCancel')).toBeInTheDocument();
  });

  it('returns the proper message for onDragOver', () => {
    result = render(<AnnouncementsComponent handler="onDragOver" />);
    expect(result.getByText('ui-myprofile.draggableList.announcements.dragOver')).toBeInTheDocument();
  });

  it('returns the proper message for onDragEnd', () => {
    result = render(<AnnouncementsComponent handler="onDragEnd" />);
    expect(result.getByText('ui-myprofile.draggableList.announcements.dragEnd')).toBeInTheDocument();
  });
});

describe('AppOrderList drag and drop', () => {
  const apps = [
    { name: 'users', displayName: 'Users', module: '@folio/users', iconData: {} },
    { name: 'inventory', displayName: 'Inventory', module: '@folio/inventory', iconData: {} },
    { name: 'orders', displayName: 'Orders', module: '@folio/orders', iconData: {} },
  ];
  const items = [{ name: 'users' }, { name: 'inventory', isNew: true }, { name: 'orders' }];

  const renderList = (props = {}) => {
    const setItems = jest.fn();
    const result = render(<AppListRenderer apps={apps} items={items} setItems={setItems} {...props} />);

    return { ...result, setItems };
  };

  afterEach(cleanup);

  it('renders items in order with display names and positions', () => {
    const { getAllByRole } = renderList();
    const listItems = getAllByRole('listitem');

    expect(listItems).toHaveLength(3);
    expect(listItems[0]).toHaveTextContent('1.');
    expect(listItems[0]).toHaveTextContent('Users');
    expect(listItems[1]).toHaveTextContent('Inventory');
    expect(listItems[2]).toHaveTextContent('3.');
    expect(listItems[2]).toHaveTextContent('Orders');
  });

  it('flags only new items', () => {
    const { getAllByRole } = renderList();
    const listItems = getAllByRole('listitem');

    expect(listItems[0]).not.toHaveTextContent('newItem');
    expect(listItems[1]).toHaveTextContent('newItem');
  });

  it('uses the given id on the list', () => {
    const { getByRole } = renderList({ id: 'my-list' });

    expect(getByRole('list')).toHaveAttribute('id', 'my-list');
  });

  it('generates an id when none is given', () => {
    const { getByRole } = renderList();

    expect(getByRole('list').id).toMatch(/^draglist-/);
  });

  it('uses itemToString to identify items', () => {
    const { getAllByRole } = renderList({
      items: [{ key: 'orders' }, { key: 'users' }],
      itemToString: (i) => i.key,
    });
    const listItems = getAllByRole('listitem');

    expect(listItems[0]).toHaveTextContent('Orders');
    expect(listItems[1]).toHaveTextContent('Users');
  });

  it('renders an empty name for apps it does not know about', () => {
    const { getAllByRole } = renderList({ items: [{ name: 'mystery' }] });

    expect(getAllByRole('listitem')).toHaveLength(1);
    expect(getAllByRole('listitem')[0]).toHaveTextContent('1.');
  });

  it('calls setItems with the reordered items when an item is dropped on another', () => {
    const { setItems } = renderList();

    act(() => dndProps.onDragEnd({ active: { id: 'users' }, over: { id: 'orders' } }));

    expect(setItems).toHaveBeenCalledTimes(1);
    expect(setItems).toHaveBeenCalledWith([items[1], items[2], items[0]]);
  });

  it('moves an item up', () => {
    const { setItems } = renderList();

    act(() => dndProps.onDragEnd({ active: { id: 'orders' }, over: { id: 'users' } }));

    expect(setItems).toHaveBeenCalledWith([items[2], items[0], items[1]]);
  });

  it('does not call setItems when dropped on itself', () => {
    const { setItems } = renderList();

    act(() => dndProps.onDragEnd({ active: { id: 'users' }, over: { id: 'users' } }));

    expect(setItems).not.toHaveBeenCalled();
  });

  it('does not call setItems when dropped outside the list', () => {
    const { setItems } = renderList();

    act(() => dndProps.onDragEnd({ active: { id: 'users' }, over: null }));

    expect(setItems).not.toHaveBeenCalled();
  });

  it('does not mutate the items prop', () => {
    const { setItems } = renderList();

    act(() => dndProps.onDragEnd({ active: { id: 'users' }, over: { id: 'orders' } }));

    expect(items.map(i => i.name)).toEqual(['users', 'inventory', 'orders']);
    expect(setItems.mock.calls[0][0]).not.toBe(items);
  });

  it('provides screen-reader announcements and instructions', () => {
    renderList();

    expect(dndProps.accessibility.screenReaderInstructions.draggable)
      .toBe('ui-myprofile.draggableList.instructions');
    expect(Object.keys(dndProps.accessibility.announcements))
      .toEqual(['onDragStart', 'onDragOver', 'onDragEnd', 'onDragCancel']);
  });
});

describe('dragEndHandler edge cases', () => {
  const itemToString = (i) => i.name;
  const items = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];

  it('ignores events with no over target', () => {
    const setItems = jest.fn();

    dragEndHandler({ active: { id: 'a' } }, items, setItems, itemToString);
    expect(setItems).not.toHaveBeenCalled();
  });
});

describe('getAnnouncementMessages content', () => {
  const formatMessage = jest.fn(({ id }, values) => `${id}:${JSON.stringify(values)}`);
  const messages = getAnnouncementMessages(['a', 'b', 'c'], formatMessage);

  it('reports 1-based position and total on drag start', () => {
    expect(messages.onDragStart({ active: { id: 'b' } }))
      .toBe('ui-myprofile.draggableList.announcements.dragStart:{"active":"b","position":2,"total":3}');
  });

  it('reports the target position on drag over, and empty when not over anything', () => {
    expect(messages.onDragOver({ active: { id: 'a' }, over: { id: 'c' } }))
      .toBe('ui-myprofile.draggableList.announcements.dragOver:{"active":"a","position":3}');
    expect(messages.onDragOver({ active: { id: 'a' }, over: null })).toBe('');
  });

  it('reports the drop position on drag end, and empty when not over anything', () => {
    expect(messages.onDragEnd({ active: { id: 'a' }, over: { id: 'b' } }))
      .toBe('ui-myprofile.draggableList.announcements.dragEnd:{"active":"a","position":2}');
    expect(messages.onDragEnd({ active: { id: 'a' }, over: null })).toBe('');
  });

  it('reports the active item on drag cancel', () => {
    expect(messages.onDragCancel({ active: { id: 'a' } }))
      .toBe('ui-myprofile.draggableList.announcements.dragCancel:{"active":"a"}');
  });
});
