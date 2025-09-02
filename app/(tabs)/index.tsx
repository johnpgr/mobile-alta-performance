import CurrencyConverter from '@/components/CurrencyConverter';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
    return (
        <SafeAreaView style={{backgroundColor: "#ffffff"}}>
            <ScrollView>
                <CurrencyConverter />
            </ScrollView>
        </SafeAreaView>
    );
}
