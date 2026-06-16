export type Language = "en" | "pt-BR";

export interface Translations {
  // Navigation tabs
  tabLive: string;
  tabInventory: string;
  tabChests: string;
  tabMarket: string;
  tabOffers: string;
  tabSettings: string;
  tabPets: string;
  tabAbout: string;
  btnBoxes: string;
  btnMini: string;
  loadingTab: string;
  tabCrashed: string;
  failedToStart: string;

  // Save status bar
  saveConnecting: string;
  saveWaitingFirstRead: string;
  saveWrittenAgo: string;
  gameRunningHint: string;

  // Live tab
  tipXpHour: string;
  tipGoldHour: string;
  xpHourUnit: string;
  goldHrUnit: string;
  xpUpdated: string;
  btnReset: string;
  sessionXp: string;
  sessionGold: string;
  elapsed: string;
  sessionXpHr: string;
  mapLabel: string;
  heroesTitle: string;
  noActiveHeroes: string;
  heroLv: string;
  heroHr: string;
  historyTitle: string;
  historyXpChanges: string;
  noXpChanges: string;
  statusWaitingFirstChange: string;
  statusNoXpGained: string;
  statusTracking: string;

  // Inventory tab
  inventoryPlaceholderWaiting: string;
  invHintPricingBg: string;
  btnStopPricing: string;
  btnRefreshPrices: string;
  colValueTooltip: string;
  searchItemsPlaceholder: string;
  titleFilterGrade: string;
  titleFilterType: string;
  titleFilterLocation: string;
  allGrades: string;
  allTypes: string;
  allLocations: string;
  locInventory: string;
  locStash: string;
  locTrading: string;
  locEquipped: string;
  locUnknown: string;
  locUnassigned: string;
  tradableOnly: string;
  inUseOnly: string;
  shownCount: string;

  // Inventory Summary
  itemsOwned: string;
  distinctItems: string;
  steamValuePriced: string;
  unopenedChests: string;
  viewChestsLink: string;
  catalogItemsUnknown: string;
  btnRefreshing: string;
  btnRefreshCatalog: string;
  catalogUpdatedMsg: string;
  catalogRefreshFailedMsg: string;
  catalogRefreshFailedNetworkMsg: string;

  // Inventory Table
  colName: string;
  colGrade: string;
  colLevel: string;
  colType: string;
  colCount: string;
  colLocation: string;
  colInUse: string;
  colPrice: string;
  colPriceLowest: string;
  colPriceMedian: string;
  colValue: string;
  noItemsMatchFilters: string;
  btnClearFilters: string;
  priceSourceMedian: string;
  priceSourceLowest: string;
  pricePending: string;
  priceNotPriced: string;
  openSteamMarket: string;
  stackValue: string;

  // Chests tab
  chestsDesc: string;
  runeNodesPurchased: string;
  chestCategoryCommon: string;
  chestCategoryStageBoss: string;
  chestCategoryActBoss: string;
  chestCategoryCommonRemaining: string;
  chestCategoryStageBossRemaining: string;
  chestCategoryActBossRemaining: string;
  chestFull: string;
  capacityFromSave: string;
  capacityBase: string;
  capacityRuneNodes: string;
  boxTrackerDesc: string;

  // Box Tracker
  boxTrackerTitle: string;
  boxTrackerEmpty: string;
  boxStatusCooldown: string;
  boxStatusReady: string;
  boxTimerReset: string;
  boxTimerDropped: string;
  boxTimerTitleOpenFull: string;
  boxTimerTitleClose: string;
  boxTrackerSummaryCooling: string;
  boxTrackerSummaryReady: string;
  boxTrackerSummaryStage: string;
  boxTrackerTrackLevels: string;
  boxTrackerClearBtn: string;
  boxTrackerPresetTitle: string;
  boxTrackerChipTracking: string;
  boxTrackerChipTapToTrack: string;
  boxTrackerEnableRouteTimer: string;
  boxTrackerRouteTimerTitle: string;
  boxTrackerRouteTimerReset: string;
  boxTrackerRouteTimerStatusWaiting: string;

  // Overlay
  overlayTitleReset: string;
  overlayTitleOpenFull: string;
  overlayTitleClose: string;
  overlayConnecting: string;
  overlayPricing: string;

  // Settings tab
  settingsStoredDesc: string;
  saveFilePathLabel: string;
  es3PasswordLabel: string;
  pollIntervalLabel: string;
  rollingWindowLabel: string;
  rollingWindowHint: string;
  marketCurrencyLabel: string;
  includeCubeXpLabel: string;
  keepWindowTopmostLabel: string;
  logHistoryCsvLabel: string;
  languageLabel: string;
  btnSaveSettings: string;
  btnResetSettings: string;
  settingsSavedResetMsg: string;
  settingsSavedImmediateMsg: string;
  settingsSaveFailedMsg: string;
  settingsResetConfirm: string;
  loadingText: string;
  settingsUpdateTitle: string;
  settingsUpdateBtnCheck: string;
  settingsUpdateChecking: string;
  settingsUpdateUpToDate: string;
  settingsUpdateAvailable: string;
  settingsUpdateError: string;

  // Error boundary
  somethingWentWrong: string;
  quitAndReopen: string;
  tryAgainBtn: string;
  connecting: string;
  boxTrackerBtn: string;
  pricesCached: string;
  updated: string;
  settingsLoadError: string;
  starting: string;
  tabCredits: string;
  creditsBaseCode: string;
  creditsTranslations: string;
  themeLabel: string;
  themeClassic: string;
  themeUnbk: string;
  boxTimerReadySoundLabel: string;
  boxTimerDropSoundLabel: string;
  soundOptionNone: string;
  soundOptionClassic: string;
  soundOptionBeep: string;
  soundOptionRetro: string;
  soundOptionAlarm: string;
  soundOptionLaser: string;
  soundOptionBubble: string;
  soundOptionDigital: string;
  soundOptionMagic: string;
  soundOptionElectric: string;

  // Pets translation keys
  petsTitle: string;
  petsIntro: string;
  petsCurrentPassive: string;
  petsNoPassives: string;
  petsUnlockFarming: string;
  petsFarmingSubtitle: string;
  petsDlcSubtitle: string;
  petsEquipped: string;
  petsUnlocked: string;
  petsInProgress: string;
  petsKillsRemaining: string;
  petsUnlockDlc: string;
  petsBestStages: string;
  petsWhereToFind: string;
  petsWaitingSave: string;
  petsKillsPerClear: string;
  petsRunsToUnlock: string;

  // Additional Inventory translation keys
  inventoryTitle: string;
  inventoryWaitingSave: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    tabLive: "Live",
    tabInventory: "Inventory",
    tabChests: "Chests",
    tabMarket: "Market",
    tabOffers: "Best Offers",
    tabSettings: "Settings",
    tabPets: "Pets",
    tabAbout: "About",
    btnBoxes: "Boxes",
    btnMini: "Mini",
    loadingTab: "Loading tab…",
    tabCrashed: "{tab} tab crashed",
    failedToStart: "UnBK - TBH Companion failed to start",

    saveConnecting: "Connecting to the save file...",
    saveWaitingFirstRead: "Waiting for the first save read...",
    saveWrittenAgo: "Save written {time}",
    gameRunningHint: "- is the game running?",

    tipXpHour:
      "XP/hour updates only when the game writes new XP to the save (about every 1-2 minutes). It holds steady between writes instead of decaying.",
    tipGoldHour:
      "Gold earned per hour. Counts gold gained only; spending (upgrades, Cube, runes) is ignored, so it's accurate while farming.",
    xpHourUnit: "XP / hour",
    goldHrUnit: "gold / hr",
    xpUpdated: "XP updated: {time}",
    btnReset: "Reset",
    sessionXp: "Session XP",
    sessionGold: "Session gold",
    elapsed: "Elapsed",
    sessionXpHr: "Session XP/hr",
    mapLabel: "Map: {map}",
    heroesTitle: "Heroes",
    noActiveHeroes: "No active heroes yet.",
    heroLv: "Lv {level}",
    heroHr: "{rate}/hr",
    historyTitle: "History",
    historyXpChanges: "- XP changes",
    noXpChanges: "No XP changes recorded yet.",
    statusWaitingFirstChange: "Waiting for first XP change...",
    statusNoXpGained: "No XP gained for {seconds}s - is the game running?",
    statusTracking: "Tracking",

    inventoryPlaceholderWaiting: "Waiting for the save file... open the game so it writes a save.",
    invHintPricingBg: "Updating Steam prices in the background: {done}/{total} ({priced} priced)",
    btnStopPricing: "Stop",
    btnRefreshPrices: "Refresh Prices",
    colValueTooltip:
      "Total stack value = unit price × quantity. Price source: lowest listing or median (30-day), whichever is available first.",
    searchItemsPlaceholder: "Search items...",
    titleFilterGrade: "Filter by grade",
    titleFilterType: "Filter by type",
    titleFilterLocation: "Filter by storage location",
    allGrades: "All grades",
    allTypes: "All types",
    allLocations: "All locations",
    locInventory: "Inventory",
    locStash: "Stash",
    locTrading: "Trading",
    locEquipped: "Equipped",
    locUnknown: "Unknown",
    locUnassigned: "Unassigned",
    tradableOnly: "Tradable only",
    inUseOnly: "In use only",
    shownCount: "{count} shown",

    itemsOwned: "items owned",
    distinctItems: "distinct",
    steamValuePriced: "Steam value (priced)",
    unopenedChests: "unopened chests",
    viewChestsLink: "View chests →",
    catalogItemsUnknown: "{count} item(s) are not in the catalog (Unknown #id).",
    btnRefreshing: "Refreshing…",
    btnRefreshCatalog: "Refresh catalog",
    catalogUpdatedMsg: "Catalog updated ({count} items).",
    catalogRefreshFailedMsg: "Refresh failed: {error}.",
    catalogRefreshFailedNetworkMsg: "Refresh failed — check your connection and try again.",

    colName: "Name",
    colGrade: "Grade",
    colLevel: "Level",
    colType: "Type",
    colCount: "Count",
    colLocation: "Location",
    colInUse: "In use",
    colPrice: "Price",
    colPriceLowest: "Lowest Price",
    colPriceMedian: "Median Price",
    colValue: "Value",
    noItemsMatchFilters: "No items match these filters.",
    btnClearFilters: "Clear filters",
    priceSourceMedian: "Recent sale median on Steam Market",
    priceSourceLowest: "Lowest listing (no recent sales on Steam)",
    pricePending: "pending",
    priceNotPriced: "Not priced (non-tradable or below Legendary gear)",
    openSteamMarket: "Open on Steam Market",
    stackValue: "stack value",

    chestsDesc:
      "Unopened chest slots from your save ({count} held across all types). Common and stage boss chests share an open cooldown — many players stockpile commons until full.",
    runeNodesPurchased: "{count} rune node(s) purchased in RuneSaveData.",
    chestCategoryCommon: "Common (gray)",
    chestCategoryStageBoss: "Stage boss (blue)",
    chestCategoryActBoss: "Act boss (red)",
    chestCategoryCommonRemaining: "common cap",
    chestCategoryStageBossRemaining: "stage boss cap",
    chestCategoryActBossRemaining: "act boss cap",
    chestFull: "Full",
    capacityFromSave: "Capacity from save: {parts}",
    capacityBase: "{base} base",
    capacityRuneNodes: "+{bonus} from {nodes} {label} node(s)",
    boxTrackerDesc:
      "Track rare boss box drops with 12-minute timers and community ideal-stage routes.",

    boxTrackerTitle: "Box tracker",
    boxTrackerEmpty: "Expand track levels above to pick boxes and start cooldown timers.",
    boxStatusCooldown: "On cooldown",
    boxStatusReady: "Ready",
    boxTimerReset: "Reset",
    boxTimerDropped: "Dropped",
    boxTimerTitleOpenFull: "Open full window",
    boxTimerTitleClose: "Close",
    boxTrackerSummaryCooling: "{count} cooling",
    boxTrackerSummaryReady: "{count} ready",
    boxTrackerSummaryStage: "Stage: {stage}",
    boxTrackerTrackLevels: "Track levels",
    boxTrackerClearBtn: "Clear",
    boxTrackerPresetTitle: "Lv {start}–{end} {extra}",
    boxTrackerChipTracking: " — tracking",
    boxTrackerChipTapToTrack: " — tap to track",
    boxTrackerEnableRouteTimer: "Enable 20m Route Timer",
    boxTrackerRouteTimerTitle: "Route Timer",
    boxTrackerRouteTimerReset: "Reset Route",
    boxTrackerRouteTimerStatusWaiting: "Waiting for first drop",

    overlayTitleReset: "Reset",
    overlayTitleOpenFull: "Open full window",
    overlayTitleClose: "Close overlay",
    overlayConnecting: "Connecting...",
    overlayPricing: " (pricing…)",

    settingsStoredDesc: "Stored in your app user-data folder as config.json.",
    saveFilePathLabel: "Save file path",
    es3PasswordLabel: "ES3 password",
    pollIntervalLabel: "Poll interval (seconds)",
    rollingWindowLabel: "Rolling window (minutes)",
    rollingWindowHint: "Changing this resets the current session.",
    marketCurrencyLabel: "Market currency",
    includeCubeXpLabel: "Include Hero-dric Cube XP in totals (resets session when toggled)",
    keepWindowTopmostLabel: "Keep main window on top",
    logHistoryCsvLabel: "Log XP history to CSV",
    languageLabel: "Language",
    btnSaveSettings: "Save settings",
    btnResetSettings: "Reset",
    settingsSavedResetMsg: "Saved. Session stats were reset for the new tracking settings.",
    settingsSavedImmediateMsg: "Saved. Save-path or poll changes take effect immediately.",
    settingsSaveFailedMsg: "Failed to save settings.",
    settingsResetConfirm:
      "Changing the rolling window or Cube XP setting resets your current session stats and history. Continue?",
    loadingText: "Loading...",
    settingsUpdateTitle: "Updates",
    settingsUpdateBtnCheck: "Check for updates",
    settingsUpdateChecking: "Checking for updates...",
    settingsUpdateUpToDate: "UnBK - TBH Companion is up to date (v{version}).",
    settingsUpdateAvailable: "New version available (v{version})!",
    settingsUpdateError: "Failed to check for updates: {error}",

    somethingWentWrong: "Something went wrong",
    quitAndReopen: "Quit and reopen the app (or restart npm run dev after pulling updates).",
    tryAgainBtn: "Try again",
    connecting: "Connecting...",
    boxTrackerBtn: "Open box tracker overlay",
    pricesCached: "prices cached",
    updated: "updated",
    settingsLoadError:
      "Settings API is not loaded. Quit the app completely and start it again (after git pull, restart npm run dev too).",
    starting: "Starting...",
    tabCredits: "Credits",
    creditsBaseCode: "Base Code Developer",
    creditsTranslations: "Translations & Enhancements",
    themeLabel: "Theme",
    themeClassic: "Classic",
    themeUnbk: "UnBK Guild",
    boxTimerReadySoundLabel: "Box timer ready/reset sound",
    boxTimerDropSoundLabel: "Box timer drop/cooldown sound",
    soundOptionNone: "None",
    soundOptionClassic: "Classic (Default)",
    soundOptionBeep: "Short Beep",
    soundOptionRetro: "Retro Chime",
    soundOptionAlarm: "Double Beep",
    soundOptionLaser: "Laser Sweep",
    soundOptionBubble: "Bubble Pop",
    soundOptionDigital: "Digital Chime",
    soundOptionMagic: "Glitter Magic",
    soundOptionElectric: "Electric Zap",

    petsTitle: "Pets",
    petsIntro:
      "{unlocked} of {total} companions unlocked. Passive bonuses apply even when a pet is not equipped — the slot is cosmetic.",
    petsCurrentPassive: "Current passive bonus",
    petsNoPassives: "Unlock pets to gain passive bonuses.",
    petsUnlockFarming: "Unlock by farming",
    petsFarmingSubtitle: "{unlocked} of {total} unlocked · {kills} kills per target monster",
    petsDlcSubtitle: "{unlocked} of {total} unlocked · purchased with the Supporter Pack",
    petsEquipped: "Equipped",
    petsUnlocked: "Unlocked",
    petsInProgress: "In progress",
    petsKillsRemaining: "{count} kills remaining",
    petsUnlockDlc: "Unlock via {dlc}",
    petsBestStages: "Best stages",
    petsWhereToFind: "Where to find it",
    petsWaitingSave: "Waiting for save data…",
    petsKillsPerClear: "~{kills} kills/clear",
    petsRunsToUnlock: "~{runs} more runs on this stage to unlock",

    inventoryTitle: "Inventory",
    inventoryWaitingSave: "Waiting for the save file... open the game so it writes a save.",
  },
  "pt-BR": {
    tabLive: "Tempo Real",
    tabInventory: "Inventário",
    tabChests: "Baús",
    tabMarket: "Mercado",
    tabOffers: "Melhores Ofertas",
    tabSettings: "Configurações",
    tabPets: "Pets",
    tabAbout: "Sobre",
    btnBoxes: "Caixas",
    btnMini: "Mini",
    loadingTab: "Carregando aba…",
    tabCrashed: "A aba de {tab} quebrou",
    failedToStart: "UnBK - TBH Companion falhou ao iniciar",

    saveConnecting: "Conectando ao arquivo de save...",
    saveWaitingFirstRead: "Aguardando a primeira leitura do save...",
    saveWrittenAgo: "Salvo {time}",
    gameRunningHint: "- o jogo está aberto?",

    tipXpHour:
      "O XP/hora é atualizado apenas quando o jogo grava novos dados de XP no arquivo de save (cerca de 1 a 2 minutos). O valor permanece estável entre as gravações em vez de diminuir.",
    tipGoldHour:
      "Ouro ganho por hora. Conta apenas o ouro recebido; gastos (melhorias, Cubo, runas) são ignorados, garantindo precisão ao farmar.",
    xpHourUnit: "XP / hora",
    goldHrUnit: "ouro / hora",
    xpUpdated: "XP atualizado: {time}",
    btnReset: "Reiniciar",
    sessionXp: "XP da Sessão",
    sessionGold: "Ouro da Sessão",
    elapsed: "Decorrido",
    sessionXpHr: "XP/hora da Sessão",
    mapLabel: "Mapa: {map}",
    heroesTitle: "Heróis",
    noActiveHeroes: "Nenhum herói ativo ainda.",
    heroLv: "Nv {level}",
    heroHr: "{rate}/hora",
    historyTitle: "Histórico",
    historyXpChanges: "- mudanças de XP",
    noXpChanges: "Nenhuma mudança de XP registrada ainda.",
    statusWaitingFirstChange: "Aguardando primeira mudança de XP...",
    statusNoXpGained: "Nenhum XP ganho por {seconds}s - o jogo está aberto?",
    statusTracking: "Rastreando",

    inventoryPlaceholderWaiting:
      "Aguardando arquivo de save... abra o jogo para que ele grave os dados.",
    invHintPricingBg:
      "Atualizando preços da Steam em segundo plano: {done}/{total} ({priced} precificados)",
    btnStopPricing: "Parar",
    btnRefreshPrices: "Atualizar Preços",
    colValueTooltip:
      "Valor total da pilha = preço unitário × quantidade. Fonte do preço: menor listagem ou mediana (30 dias), o que estiver disponível primeiro.",
    searchItemsPlaceholder: "Buscar itens...",
    titleFilterGrade: "Filtrar por qualidade",
    titleFilterType: "Filtrar por tipo",
    titleFilterLocation: "Filtrar por local de armazenamento",
    allGrades: "Todas as qualidades",
    allTypes: "Todos os tipos",
    allLocations: "Todos os locais",
    locInventory: "Inventário",
    locStash: "Stash",
    locTrading: "Trocas",
    locEquipped: "Equipado",
    locUnknown: "Desconhecido",
    locUnassigned: "Não atribuído",
    tradableOnly: "Apenas negociáveis",
    inUseOnly: "Apenas em uso",
    shownCount: "{count} exibidos",

    itemsOwned: "itens possuídos",
    distinctItems: "distintos",
    steamValuePriced: "Valor Steam (precificado)",
    unopenedChests: "baús fechados",
    viewChestsLink: "Ver baús →",
    catalogItemsUnknown: "{count} item(s) não estão no catálogo (Unknown #id).",
    btnRefreshing: "Atualizando…",
    btnRefreshCatalog: "Atualizar catálogo",
    catalogUpdatedMsg: "Catálogo atualizado ({count} itens).",
    catalogRefreshFailedMsg: "Falha ao atualizar: {error}.",
    catalogRefreshFailedNetworkMsg: "Falha ao atualizar — verifique sua conexão e tente novamente.",

    colName: "Nome",
    colGrade: "Qualidade",
    colLevel: "Nível",
    colType: "Tipo",
    colCount: "Qtd",
    colLocation: "Local",
    colInUse: "Em uso",
    colPrice: "Preço",
    colPriceLowest: "Menor Preço",
    colPriceMedian: "Preço Médio",
    colValue: "Valor",
    noItemsMatchFilters: "Nenhum item corresponde aos filtros.",
    btnClearFilters: "Limpar filtros",
    priceSourceMedian: "Média de vendas recentes no Mercado Steam",
    priceSourceLowest: "Menor preço listado (sem vendas recentes na Steam)",
    pricePending: "pendente",
    priceNotPriced: "Não precificado (não negociável ou abaixo de Lendário)",
    openSteamMarket: "Abrir no Mercado Steam",
    stackValue: "valor do lote",

    chestsDesc:
      "Slots de baús fechados do seu save ({count} guardados de todos os tipos). Baús comuns e de chefe de fase compartilham o mesmo tempo de recarga para abrir — muitos jogadores acumulam comuns até encher.",
    runeNodesPurchased: "{count} nó(s) de runa comprados em RuneSaveData.",
    chestCategoryCommon: "Comum (cinza)",
    chestCategoryStageBoss: "Chefe de fase (azul)",
    chestCategoryActBoss: "Chefe de ato (vermelho)",
    chestCategoryCommonRemaining: "limite de comum",
    chestCategoryStageBossRemaining: "limite de chefe de fase",
    chestCategoryActBossRemaining: "limite de chefe de ato",
    chestFull: "Cheio",
    capacityFromSave: "Capacidade do save: {parts}",
    capacityBase: "{base} base",
    capacityRuneNodes: "+{bonus} de {nodes} nó(s) {label}",
    boxTrackerDesc:
      "Rastreie drops de caixas de chefes raros com cronômetros de 12 minutos e rotas de fase ideal da comunidade.",

    boxTrackerTitle: "Rastreador de caixas",
    boxTrackerEmpty:
      "Expanda 'Rastrear níveis' acima para escolher caixas e iniciar cronômetros de recarga.",
    boxStatusCooldown: "Em recarga",
    boxStatusReady: "Pronto",
    boxTimerReset: "Limpar",
    boxTimerDropped: "Dropei",
    boxTimerTitleOpenFull: "Abrir janela completa",
    boxTimerTitleClose: "Fechar",
    boxTrackerSummaryCooling: "{count} em recarga",
    boxTrackerSummaryReady: "{count} pronto",
    boxTrackerSummaryStage: "Fase: {stage}",
    boxTrackerTrackLevels: "Rastrear níveis",
    boxTrackerClearBtn: "Limpar",
    boxTrackerPresetTitle: "Nv {start}–{end} {extra}",
    boxTrackerChipTracking: " — rastreando",
    boxTrackerChipTapToTrack: " — toque para rastrear",
    boxTrackerEnableRouteTimer: "Habilitar Timer de Rota (20m)",
    boxTrackerRouteTimerTitle: "Timer de Rota",
    boxTrackerRouteTimerReset: "Reiniciar Rota",
    boxTrackerRouteTimerStatusWaiting: "Aguardando primeiro drop",

    overlayTitleReset: "Reiniciar",
    overlayTitleOpenFull: "Abrir janela completa",
    overlayTitleClose: "Fechar overlay",
    overlayConnecting: "Conectando...",
    overlayPricing: " (precificando…)",

    settingsStoredDesc: "Armazenado na pasta user-data do aplicativo como config.json.",
    saveFilePathLabel: "Caminho do arquivo de save",
    es3PasswordLabel: "Senha do ES3",
    pollIntervalLabel: "Intervalo de atualização (segundos)",
    rollingWindowLabel: "Janela móvel (minutos)",
    rollingWindowHint: "Alterar isso redefine a sessão atual.",
    marketCurrencyLabel: "Moeda do mercado",
    includeCubeXpLabel: "Incluir XP do Cubo Hero-drico nos totais (redefine a sessão ao alterar)",
    keepWindowTopmostLabel: "Manter janela principal no topo",
    logHistoryCsvLabel: "Registrar histórico de XP em CSV",
    languageLabel: "Idioma",
    btnSaveSettings: "Salvar configurações",
    btnResetSettings: "Reiniciar",
    settingsSavedResetMsg:
      "Salvo. As estatísticas da sessão foram redefinidas para as novas configurações de rastreamento.",
    settingsSavedImmediateMsg:
      "Salvo. As alterações de caminho de save ou intervalo têm efeito imediato.",
    settingsSaveFailedMsg: "Falha ao salvar configurações.",
    settingsResetConfirm:
      "Alterar a janela móvel ou o XP do Cubo redefine as estatísticas e o histórico da sessão atual. Continuar?",
    loadingText: "Carregando...",
    settingsUpdateTitle: "Atualizações",
    settingsUpdateBtnCheck: "Verificar atualizações",
    settingsUpdateChecking: "Verificando atualizações...",
    settingsUpdateUpToDate: "O UnBK - TBH Companion está atualizado (v{version}).",
    settingsUpdateAvailable: "Nova versão disponível (v{version})!",
    settingsUpdateError: "Falha ao verificar atualizações: {error}",

    somethingWentWrong: "Algo deu errado",
    quitAndReopen:
      "Feche e reabra o aplicativo (ou reinicie npm run dev após baixar as atualizações).",
    tryAgainBtn: "Tentar novamente",
    connecting: "Conectando...",
    boxTrackerBtn: "Abrir sobreposição do rastreador",
    pricesCached: "preços em cache",
    updated: "atualizado",
    settingsLoadError:
      "A API de Configurações não está carregada. Feche o aplicativo completamente e inicie-o novamente (após o git pull, reinicie npm run dev também).",
    starting: "Iniciando...",
    tabCredits: "Créditos",
    creditsBaseCode: "Desenvolvedor do Código Base",
    creditsTranslations: "Traduções & Melhorias",
    themeLabel: "Tema",
    themeClassic: "Clássico",
    themeUnbk: "Guilda UnBK",
    boxTimerReadySoundLabel: "Som do timer de baú (pronto/reset)",
    boxTimerDropSoundLabel: "Som do timer de baú (drop/cooldown)",
    soundOptionNone: "Nenhum",
    soundOptionClassic: "Clássico (Padrão)",
    soundOptionBeep: "Beep Curto",
    soundOptionRetro: "Chime Retro",
    soundOptionAlarm: "Beep Duplo (Alarme)",
    soundOptionLaser: "Laser Sweep",
    soundOptionBubble: "Bubble Pop (Bolha)",
    soundOptionDigital: "Chime Digital",
    soundOptionMagic: "Magia Glitter",
    soundOptionElectric: "Zap Elétrico",

    petsTitle: "Pets",
    petsIntro:
      "{unlocked} de {total} companheiros desbloqueados. Os bônus passivos se aplicam mesmo quando um pet não está equipado — o slot é cosmético.",
    petsCurrentPassive: "Bônus passivo atual",
    petsNoPassives: "Desbloqueie pets para ganhar bônus passivos.",
    petsUnlockFarming: "Desbloquear farmando",
    petsFarmingSubtitle: "{unlocked} de {total} desbloqueados · {kills} kills por monstro alvo",
    petsDlcSubtitle: "{unlocked} de {total} desbloqueados · adquirido com o Supporter Pack",
    petsEquipped: "Equipado",
    petsUnlocked: "Desbloqueado",
    petsInProgress: "Em progresso",
    petsKillsRemaining: "{count} kills restantes",
    petsUnlockDlc: "Desbloqueie via {dlc}",
    petsBestStages: "Melhores fases",
    petsWhereToFind: "Onde encontrar",
    petsWaitingSave: "Aguardando dados do save…",
    petsKillsPerClear: "~{kills} kills por limpeza",
    petsRunsToUnlock: "~{runs} rodadas nesta fase para desbloquear",

    inventoryTitle: "Inventário",
    inventoryWaitingSave: "Aguardando arquivo de save... abra o jogo para que ele grave os dados.",
  },
};

export function t(
  lang: Language,
  key: keyof Translations,
  replacements?: Record<string, string | number>,
): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.en;
  let text = dict[key] ?? TRANSLATIONS.en[key] ?? "";
  if (replacements) {
    for (const [k, v] of Object.entries(replacements)) {
      text = text.replace(new RegExp(`{${k}}`, "g"), String(v));
    }
  }
  return text;
}
