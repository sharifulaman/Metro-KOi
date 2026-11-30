import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';

import { ScreenHeader } from '@/components/metro';
import { Button, Card, InfoNote, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { goBack } from '@/lib/nav';

/** The official top-up site. It opens in the phone's own browser, so this app never handles the login or the payment. */
const RECHARGE_URL = 'https://rapidpass.com.bd/login';

/** How to recharge an MRT / Rapid Pass online: the steps, the official site, then a card scan for the new balance. */
export default function CardRechargeScreen() {
  const { t } = useT();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const open = () => {
    setFailed(false);
    Linking.openURL(RECHARGE_URL).catch(() => setFailed(true));
  };

  return (
    <Screen scroll gap={4}>
      <ScreenHeader title={t('recharge.title')} onBack={() => goBack()} backLabel={t('common.back')} />
      <Card padding={4} gap={3}>
        <Text>{t('recharge.step1')}</Text>
        <Text>{t('recharge.step2')}</Text>
        <Text weight={700}>{t('recharge.step3')}</Text>
        <Text>{t('recharge.step4')}</Text>
      </Card>
      <InfoNote icon="clock" text={t('recharge.pending')} />
      <InfoNote icon="shield" text={t('recharge.safety')} />
      {failed ? <InfoNote icon="warning" tone="danger" text={t('recharge.openFailed')} /> : null}
      <Button label={t('recharge.open')} icon="arrowUpRight" fullWidth onPress={open} testID="recharge-open" />
      <Button label={t('card.scanCard')} icon="nfc" variant="secondary" fullWidth onPress={() => router.push('/card/scan')} />
    </Screen>
  );
}
