import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { PickerBox, pickerBoxStyle } from './PickerBox';
import { SearchBar } from './SearchBar';
import { Sheet } from './Sheet';
import { TextField } from './TextField';

export interface SelectOption {
  id: string;
  title: string;
  detail?: string | null;
}

interface SelectFieldProps {
  label: string;
  placeholder: string;
  options: SelectOption[];
  value: string | null;
  onChange: (id: string | null) => void;
  icon?: IconName;
  error?: string;
  /** Adds a first choice that clears the field, with this text. */
  emptyOption?: string;
  /** Lets her add a choice by typing its name. Returns the new id. */
  onCreate?: (name: string) => Promise<string | null>;
  createLabel?: string;
}

/** Pick one of many. Long lists can be searched. */
export function SelectField({
  label,
  placeholder,
  options,
  value,
  onChange,
  icon,
  error,
  emptyOption,
  onCreate,
  createLabel,
}: SelectFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState<string | null>(null);
  const selected = options.find((option) => option.id === value);
  const wanted = query.trim().toLocaleLowerCase();
  const shown = options.filter(({ title, detail }) =>
    `${title} ${detail ?? ''}`.toLocaleLowerCase().includes(wanted),
  );

  const close = () => {
    setOpen(false);
    setQuery('');
    setNewName(null);
  };
  const choose = (id: string | null) => {
    onChange(id);
    close();
  };
  const create = async () => {
    if (!newName?.trim() || !onCreate) return;
    const id = await onCreate(newName);
    if (id) choose(id);
  };

  return (
    <>
      <PickerBox
        icon={icon}
        label={label}
        text={selected?.title ?? placeholder}
        empty={!selected}
        error={error}
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} title={label} onClose={close}>
        {options.length > 8 ? (
          <SearchBar value={query} onChange={setQuery} placeholder={t('common.search')} />
        ) : null}
        {emptyOption && !wanted ? (
          <Option title={emptyOption} selected={value === null} onPress={() => choose(null)} />
        ) : null}
        {shown.map((option) => (
          <Option
            key={option.id}
            title={option.title}
            detail={option.detail}
            selected={option.id === value}
            onPress={() => choose(option.id)}
          />
        ))}
        {shown.length === 0 && !onCreate ? (
          <AppText align="center">{t('common.nothingFound')}</AppText>
        ) : null}
        {onCreate && createLabel ? (
          newName === null ? (
            <Button
              variant="secondary"
              icon="plus"
              label={createLabel}
              onPress={() => setNewName('')}
            />
          ) : (
            <>
              <TextField label={createLabel} value={newName} onChange={setNewName} autoFocus />
              <Button label={t('common.save')} onPress={() => void create()} />
            </>
          )
        ) : null}
      </Sheet>
    </>
  );
}

interface OptionProps {
  title: string;
  detail?: string | null;
  selected: boolean;
  onPress: () => void;
}

function Option({ title, detail, selected, onPress }: OptionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[pickerBoxStyle, selected && styles.selected]}
    >
      <View style={styles.fill}>
        <AppText variant="label">{title}</AppText>
        {detail ? <AppText variant="caption">{detail}</AppText> : null}
      </View>
      {selected ? <Icon name="check" size={22} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  selected: { borderColor: colors.burgundy },
});
