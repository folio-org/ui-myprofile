import { Field } from 'react-final-form';
import { FormattedMessage, useIntl } from 'react-intl';
import PropTypes from 'prop-types';
import { useQueryClient } from 'react-query';

import {
  Button,
  LoadingPane,
  Pane,
  PaneFooter,
  RadioButton,
  RadioButtonGroup,
} from '@folio/stripes/components';
import {
  COLOR_SCHEME_KEY,
  preferencesSettings,
  TitleManager,
  USER_PREFERENCES_QUERY_KEY,
  useCallout,
  useSettings,
  useStripes,
} from '@folio/stripes/core';
import stripesFinalForm from '@folio/stripes/final-form';

const OS = 'os';
const LIGHT = 'light';
const DARK = 'dark';

// RadioButtonGroup hands the raw change event to onChange; react-final-form warns when it
// gets a radio event on a Field without type="radio", but type="radio" would stop the
// field from supplying its value to the group. Pass the value instead of the event.
const ColorSchemeGroup = ({ input, ...rest }) => (
  <RadioButtonGroup
    {...rest}
    input={{ ...input, onChange: (e) => input.onChange(e.target.value) }}
  />
);

ColorSchemeGroup.propTypes = {
  input: PropTypes.shape({
    onChange: PropTypes.func.isRequired,
  }).isRequired,
};

const AppearanceForm = ({ handleSubmit, pristine, submitting }) => {
  const { formatMessage } = useIntl();

  const footer = (
    <PaneFooter
      renderEnd={(
        <Button
          buttonStyle="primary"
          disabled={pristine || submitting}
          marginBottom0
          type="submit"
        >
          <FormattedMessage id="ui-myprofile.settings.appearance.save" />
        </Button>
      )}
    />
  );

  return (
    <form id="appearance-form" onSubmit={handleSubmit}>
      <Pane
        defaultWidth="fill"
        footer={footer}
        id="appearancePane"
        paneTitle={formatMessage({ id: 'ui-myprofile.settings.appearance.label' })}
      >
        <Field
          component={ColorSchemeGroup}
          label={<FormattedMessage id="ui-myprofile.settings.appearance.colorScheme" />}
          name={COLOR_SCHEME_KEY}
        >
          <RadioButton
            id="color-scheme-os"
            label={<FormattedMessage id="ui-myprofile.settings.appearance.colorScheme.os" />}
            value={OS}
          />
          <RadioButton
            id="color-scheme-light"
            label={<FormattedMessage id="ui-myprofile.settings.appearance.colorScheme.light" />}
            value={LIGHT}
          />
          <RadioButton
            id="color-scheme-dark"
            label={<FormattedMessage id="ui-myprofile.settings.appearance.colorScheme.dark" />}
            value={DARK}
          />
        </Field>
      </Pane>
    </form>
  );
};

AppearanceForm.propTypes = {
  handleSubmit: PropTypes.func.isRequired,
  pristine: PropTypes.bool,
  submitting: PropTypes.bool,
};

const StripesAppearanceForm = stripesFinalForm({
  navigationCheck: true,
  enableReinitialize: true,
})(AppearanceForm);

const Appearance = () => {
  const { formatMessage } = useIntl();
  const callout = useCallout();
  const stripes = useStripes();
  const queryClient = useQueryClient();

  const {
    settings,
    isLoading,
    updateSetting,
  } = useSettings({
    scope: preferencesSettings.SCOPE,
    key: COLOR_SCHEME_KEY,
    userId: stripes.user?.user?.id,
  });

  // the stored value is 'os', 'light', or 'dark'; no stored value means light.
  // useSettings returns {} when nothing is stored.
  const stored = typeof settings === 'string' ? settings : LIGHT;

  const onSubmit = async (values) => {
    const value = values[COLOR_SCHEME_KEY];

    try {
      await updateSetting(value);
      // stripes-core's MainContainer reads the preference through this query and sets
      // data-color-scheme from it; invalidate it so the new scheme applies immediately.
      await queryClient.invalidateQueries(USER_PREFERENCES_QUERY_KEY);
      callout.sendCallout({ message: formatMessage({ id: 'ui-myprofile.settings.appearance.saveSuccess' }) });
    } catch {
      callout.sendCallout({ type: 'error', message: formatMessage({ id: 'ui-myprofile.settings.appearance.saveError' }) });
    }
  };

  if (isLoading) {
    return <LoadingPane id="appearancePane" />;
  }

  return (
    <TitleManager record={formatMessage({ id: 'ui-myprofile.settings.appearance.label' })}>
      <StripesAppearanceForm
        initialValues={{ [COLOR_SCHEME_KEY]: stored }}
        onSubmit={onSubmit}
      />
    </TitleManager>
  );
};

export default Appearance;
