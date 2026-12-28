import { MemoryRouter } from 'react-router-dom';
import { QueryClient } from 'react-query';

import { useSettings } from '@folio/stripes/core';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@folio/jest-config-stripes/testing-library/react';

import Appearance from './Appearance';
import Harness from '../../../test/jest/helpers/Harness';

const renderAppearance = () => render(
  <MemoryRouter>
    <Harness>
      <Appearance />
    </Harness>
  </MemoryRouter>
);

describe('Appearance', () => {
  const mockUpdateSetting = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    useSettings.mockImplementation(() => ({
      settings: {},
      isLoading: false,
      updateSetting: mockUpdateSetting,
    }));
  });

  it('queries the color-scheme preference for the current user', () => {
    renderAppearance();

    expect(useSettings).toHaveBeenCalledWith({
      scope: 'stripes-core.prefs.manage',
      key: 'color-scheme',
      userId: 'b1add99d-530b-5912-94f3-4091b4d87e2c',
    });
  });

  it('renders the three options', () => {
    renderAppearance();

    expect(screen.getByRole('radio', { name: 'ui-myprofile.settings.appearance.colorScheme.os' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'ui-myprofile.settings.appearance.colorScheme.light' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'ui-myprofile.settings.appearance.colorScheme.dark' })).toBeInTheDocument();
  });

  describe('when no preference is stored', () => {
    it('selects Light', () => {
      renderAppearance();

      expect(screen.getByRole('radio', { name: 'ui-myprofile.settings.appearance.colorScheme.light' })).toBeChecked();
    });
  });

  describe.each([
    ['os', 'ui-myprofile.settings.appearance.colorScheme.os'],
    ['light', 'ui-myprofile.settings.appearance.colorScheme.light'],
    ['dark', 'ui-myprofile.settings.appearance.colorScheme.dark'],
  ])('when the stored preference is "%s"', (stored, label) => {
    it('selects the matching option', () => {
      useSettings.mockImplementation(() => ({
        settings: stored,
        isLoading: false,
        updateSetting: mockUpdateSetting,
      }));

      renderAppearance();

      expect(screen.getByRole('radio', { name: label })).toBeChecked();
    });
  });

  describe('when settings are loading', () => {
    it('does not render the form', () => {
      useSettings.mockImplementation(() => ({
        settings: {},
        isLoading: true,
        updateSetting: mockUpdateSetting,
      }));

      renderAppearance();

      expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    });
  });

  describe('saving', () => {
    it('disables Save until the selection changes', () => {
      renderAppearance();

      expect(screen.getByRole('button', { name: 'ui-myprofile.settings.appearance.save' })).toBeDisabled();

      fireEvent.click(screen.getByRole('radio', { name: 'ui-myprofile.settings.appearance.colorScheme.dark' }));

      expect(screen.getByRole('button', { name: 'ui-myprofile.settings.appearance.save' })).toBeEnabled();
    });

    it.each([
      ['dark', 'dark'],
      ['os', 'os'],
    ])('stores "%s" when that option is chosen', async (id, value) => {
      renderAppearance();

      fireEvent.click(screen.getByRole('radio', { name: `ui-myprofile.settings.appearance.colorScheme.${id}` }));
      fireEvent.click(screen.getByRole('button', { name: 'ui-myprofile.settings.appearance.save' }));

      await waitFor(() => expect(mockUpdateSetting).toHaveBeenCalledWith(value));
    });

    it('invalidates the user-preferences query so the scheme applies immediately', async () => {
      const spy = jest.spyOn(QueryClient.prototype, 'invalidateQueries');

      renderAppearance();

      fireEvent.click(screen.getByRole('radio', { name: 'ui-myprofile.settings.appearance.colorScheme.dark' }));
      fireEvent.click(screen.getByRole('button', { name: 'ui-myprofile.settings.appearance.save' }));

      await waitFor(() => expect(spy).toHaveBeenCalledWith(['stripes-core', 'userPreferences']));

      spy.mockRestore();
    });
  });
});
