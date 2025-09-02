import React, { useState, useEffect } from 'react';
import { Text, View, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ExchangeRates {
    [key: string]: number;
}

interface CurrencyData {
    rates: ExchangeRates;
    timestamp: number;
}

const CACHE_KEY = 'currency_rates';
const CACHE_DURATION = 5 * 60 * 1000;

type Currency = {
    code: string;
    name: string;
};

const CURRENCIES: Array<Currency> = [
    { code: 'BRL', name: 'Real' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'Libra Esterlina' },
    { code: 'JPY', name: 'Iene Japonês' },
    { code: 'CAD', name: 'Dólar Canadense' },
    { code: 'AUD', name: 'Dólar Australiano' },
    { code: 'CHF', name: 'Franco Suíço' },
    { code: 'CNY', name: 'Yuan Chinês' },
    { code: 'MXN', name: 'Peso Mexicano' },
];

const CURRENCY_SYMBOLS: Record<Currency['code'], string> = {
    BRL: 'R$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CAD: 'C$',
    AUD: 'A$',
    CHF: 'CHF',
    CNY: '¥',
    MXN: 'MX$',
};

export default function CurrencyConverter() {
    const [rates, setRates] = useState<ExchangeRates>({});
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    useEffect(() => {
        loadCurrencyRates();
    }, []);

    const loadCurrencyRates = async () => {
        try {
            setLoading(true);

            const cachedData = await loadFromCache();
            if (cachedData && !isCacheExpired(cachedData.timestamp)) {
                setRates(cachedData.rates);
                setLastUpdated(new Date(cachedData.timestamp));
                setLoading(false);
                return;
            }

            await fetchFromAPI();
        } catch (error) {
            console.error('Error loading currency rates:', error);
            Alert.alert('Erro', 'Falha ao carregar as taxas de câmbio');
        } finally {
            setLoading(false);
        }
    };

    const loadFromCache = async (): Promise<CurrencyData | null> => {
        try {
            const cached = await AsyncStorage.getItem(CACHE_KEY);
            return cached ? JSON.parse(cached) : null;
        } catch (error) {
            console.error('Error loading from cache:', error);
            return null;
        }
    };

    const isCacheExpired = (timestamp: number): boolean => {
        return Date.now() - timestamp > CACHE_DURATION;
    };

    const fetchFromAPI = async () => {
        try {
            const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD');

            if (response.data && response.data.rates) {
                const newData: CurrencyData = {
                    rates: response.data.rates,
                    timestamp: Date.now(),
                };

                setRates(newData.rates);
                setLastUpdated(new Date(newData.timestamp));

                await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(newData));
            }
        } catch (error) {
            console.error('Error fetching from API:', error);

            const cachedData = await loadFromCache();
            if (cachedData) {
                setRates(cachedData.rates);
                setLastUpdated(new Date(cachedData.timestamp));
                Alert.alert('Modo offline', 'Usando taxas de câmbio em cache');
            } else {
                throw error;
            }
        }
    };

    const formatRate = (rate: number, code: string): string => {
        try {
            return new Intl.NumberFormat(undefined, {
                style: 'currency',
                currency: code,
                currencyDisplay: 'narrowSymbol',
            }).format(rate);
        } catch {
            const symbol = CURRENCY_SYMBOLS[code] ?? '';
            const formatted = rate.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
            return `${symbol ? symbol + ' ' : ''}${formatted}`;
        }
    };

    const formatLastUpdated = (): string => {
        if (!lastUpdated) return '';

        const now = new Date();
        const diffMs = now.getTime() - lastUpdated.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Agora mesmo';
        if (diffMins < 60) return `${diffMins} min atrás`;

        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h atrás`;

        return lastUpdated.toLocaleDateString();
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Carregando taxas de câmbio...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                Cotação do dólar
            </Text>

            {lastUpdated && (
                <Text style={styles.lastUpdated}>
                    Última atualização: {formatLastUpdated()}
                </Text>
            )}

            <View style={styles.ratesContainer}>
                {CURRENCIES.map((currency) => {
                    const rate = rates[currency.code];
                    if (!rate) return null;

                    return (
                        <View key={currency.code} style={styles.rateRow}>
                            <View style={styles.currencyInfo}>
                                <Text style={styles.currencyCode}>
                                    {currency.code}
                                </Text>
                                <Text style={styles.currencyName}>
                                    {currency.name}
                                </Text>
                            </View>
                            <Text style={styles.rate}>
                                {formatRate(rate, currency.code)}
                            </Text>
                        </View>
                    );
                })}
            </View>

            <Text style={styles.refreshNote}>
                As taxas são atualizadas automaticamente a cada 5 minutos
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
    },
    loadingContainer: {
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 12,
        textAlign: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    lastUpdated: {
        fontSize: 12,
        textAlign: 'center',
        marginBottom: 16,
        opacity: 0.7,
    },
    ratesContainer: {
        gap: 12,
    },
    rateRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: 'rgba(0, 122, 255, 0.1)',
    },
    currencyInfo: {
        flex: 1,
    },
    currencyCode: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    currencyName: {
        fontSize: 12,
        opacity: 0.7,
    },
    rate: {
        fontSize: 16,
        color: '#007AFF',
    },
    refreshNote: {
        fontSize: 11,
        textAlign: 'center',
        marginTop: 16,
        marginBottom: 48,
        opacity: 0.6,
    },
});
