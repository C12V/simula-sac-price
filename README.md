# Simulador SAC e Price

Aplicação web estática em portugues para comparar financiamentos nos sistemas SAC e Price diretamente no navegador, sem dependências externas e funcionando 100% offline.

## Diferença pratica entre SAC e Price

No sistema **SAC** (Sistema de Amortização Constante), a parte da parcela que abate a divida e igual todos os meses. Como os juros incidem sobre um saldo devedor que cai mais rápido, a primeira parcela e mais alta e as seguintes diminuem ao longo do contrato.

No sistema **Price**, a parcela base (sem seguro e taxas) permanece fixa do inicio ao fim. Nos primeiros meses a maior parte do pagamento vai para juros e pouco reduz o saldo devedor. Em prazos longos, isso costuma resultar em um total de juros maior do que no SAC.

## Por que amortizar no prazo reduz tanto os juros

Quando voce faz uma amortização extraordinaria e escolhe **abater prazo**, o valor extra cai diretamente no saldo devedor e mantem a amortização mensal padrão. Isso elimina parcelas inteiras do fim do contrato e impede que juros continuem sendo calculados sobre esse saldo por varios anos.

Já a opcao **reduzir prestacao** dilui o saldo restante pelo prazo que sobra, aliviando o orçamento mensal, mas economizando menos juros no acumulado total.

## Recursos

- Cálculo mes a mes para SAC e Price com taxa anual ou mensal.
- Inclusao de seguro/taxa mensal opcional.
- Amortizacoes extras pontuais ou recorrentes com escolha entre abater prazo ou reduzir prestacao.
- Tres gráficos SVG comparativos: evolucao da parcela, saldo devedor e proporcao principal vs juros.
- Exportação da tabela selecionada em CSV compativel com planilhas e proteção contra formulas em celulas.

## Publicacao na Vercel e GitHub Pages

O projeto e composto apenas por HTML, CSS e JavaScript estaticos.

Na **Vercel**, o arquivo `vercel.json` na raiz já configura os headers de seguranca HTTP (CSP restritiva, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP e CORP). Basta importar o repositório ou executar `vercel --prod` na pasta do projeto.

No **GitHub Pages**, ative a publicacao a partir do branch principal na raiz do repositório.

## Verificação

```bash
python3 tests/verify.py
```

## Licença

MIT - 2026 Carlos.
