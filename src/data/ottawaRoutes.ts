// Ottawa simulation snapshots. Road and foot paths from OSRM using OpenStreetMap data.
// © OpenStreetMap contributors, ODbL 1.0 — https://www.openstreetmap.org/copyright
// Coordinates are longitude, latitude. Paths use delta-encoded microdegrees.
interface SavedRoad {
  request: [number, number];
  street: string;
  paths: {seconds: number; meters: number; path: string; via: string[]}[];
}

export const roads: Record<string, SavedRoad> = {
  "market": {
    "request": [
      -75.6927,
      45.4289
    ],
    "street": "Clarence Street",
    "paths": [
      {
        "seconds": 311,
        "meters": 2781.6,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBmI}BqSyFcIgCuHaCqDiAyQaGwIqCiEsAeEuAqBs@mC_AiC_AoG_CeIcDyKcEqJwD{HiCyAi@o@WuPeGkHmCCA}Ak@yCiAn@cAtA{BzAkBvLgOfJsGpHmJ`EgFdCyCpk@et@vAiB|@iA~DaFlA}ApU{YEmCCy@Us@g@q@}AgAiSkG_YcJ_QuFwPsFsIkBuAc@mCy@mDgAaF}AcEwAgXkJaBi@}CaA",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Rideau Street",
          "Sussex Drive",
          "Clarence Street"
        ]
      }
    ]
  },
  "arts": {
    "request": [
      -75.693562,
      45.421326
    ],
    "street": "National Arts Centre",
    "paths": [
      {
        "seconds": 259.8,
        "meters": 2322.1,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBUfAk@`AgAdAy@j@uAh@eY|IcRxFs]pK}Af@mAb@gCjAoBlA{EhE_D|DwVzZeArAoCdDsDdE{HlIgD|DeBpBwA~AoDlE{CpDuCnD}CxDzBdChBvCZjCYr@eDnDa@H",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Elgin Street"
        ]
      }
    ]
  },
  "bridge": {
    "request": [
      -75.688392,
      45.424004
    ],
    "street": "Mackenzie King Bridge access",
    "paths": [
      {
        "seconds": 310.9,
        "meters": 2801.6,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBmI}BqSyFcIgCuHaCqDiAyQaGwIqCiEsAeEuAqBs@mC_AiC_AoG_CeIcDyKcEqJwD{HiCyAi@}J~@yBPqBRaDZ}C`@cDp@mD|@}D|AaDhB}HvG}G|JwGfJsBrC_CfCcDjDuEmBmCiAuV{NwKwFqSmHqg@wJq\\uHq@OaB_@yc@sNuDgAwBhC[\\mTpWmCbDsH|IwAbBmEjFiBxB{AfB}AlBqFrGzCfApCbAQpAwGbI",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Mackenzie Avenue",
          "Daly Avenue",
          "Nicholas Street"
        ]
      }
    ]
  },
  "parliament": {
    "request": [
      -75.7009,
      45.4236
    ],
    "street": "Parliament Hill access",
    "paths": [
      {
        "seconds": 209.4,
        "meters": 1661.9,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB~CiD`GgHxAeBhRiV\\c@|CeEzA_DLWjEkGqDoAoBq@oP{EaF_CyBuAkByAgAwAaAmB]{AQ{@KiAFsCReC",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Parliament Road"
        ]
      }
    ]
  },
  "elgin": {
    "request": [
      -75.6907,
      45.4167
    ],
    "street": "Off MacLaren Street",
    "paths": [
      {
        "seconds": 342.9,
        "meters": 3024.4,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCmCfFkEvIoH~N]l@e@z@yDbH}CbG_Tv`@gApBo@dB}GfN{GfN_CxEmBxDmRp_@sAlCWd@{Sd`@sBvDeDsBaBcA]SuKaGmCoAgDuAaBk@yFoByEaB{UiHcNwDoSuFYGsAYoDu@_HqAi@KkRoD{VyEcBc@qJoC{C}@mC{@{JaDyDmA{@YyBs@uC_AqDiAiDgA_DcA_F_BiSkGiBk@}Ae@{@WmC{@oCy@uC}@oC{@{Ai@u@]}BwAgE}A_G_BaDeAaCy@uHgCgqAcb@aBg@oC{@wMaE}McEiQoFoDgAsk@iQcBg@iCy@{e@eOuEyAie@}NwAe@}CaAcDgAqXwIcHyBuC}@iNmEo]cKsDoAmDkAaCs@wMeEe@OaBg@qDiAeEsAwSuGmxAic@{LsDoEsAaEoAcW_IwHaCw_A{YyO}EsDiAiBk@oBq@sd@gNuIkCuBo@{T}GoNiEa@MaTsG_D_AsDkAwSwGq]yKk`@aMwZsJmEwAkB|BiPxRoKhMoAfB~DjAxRdGrc@dNgAtAmA|A",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Somerset Street West",
          "Elgin Street",
          "MacLaren Street"
        ]
      },
      {
        "seconds": 345.9,
        "meters": 2980.3,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBaChCe@f@kXd[aD`BmCzAu@b@iBxAaMzLeB`BuFbFiBjBc@`@oBnBkVnZu@z@kDtD{AlBsMrPGH_IjJoB~BqBhC{BrCaDbEyVx[a@h@eAtAgAtAe@l@mQlUkF|GuAhB}AjBa\\`a@yBnCqBhC{CvDwAhBe@l@kCdDaCzCaBrBy@dAwAfB_BtBm^je@g_@de@eB~BcDgAqXwIcHyBuC}@iNmEo]cKsDoAmDkAaCs@wMeEe@OaBg@qDiAeEsAwSuGmxAic@{LsDoEsAaEoAcW_IwHaCw_A{YyO}EsDiAiBk@oBq@sd@gNuIkCuBo@{T}GoNiEa@MaTsG_D_AsDkAwSwGq]yKk`@aMwZsJmEwAkB|BiPxRoKhMoAfB~DjAxRdGrc@dNgAtAmA|A",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Lyon Street North",
          "Somerset Street West",
          "Elgin Street",
          "MacLaren Street"
        ]
      }
    ]
  },
  "canal": {
    "request": [
      -75.686695,
      45.422066
    ],
    "street": "Colonel By Drive",
    "paths": [
      {
        "seconds": 308.6,
        "meters": 2841.2,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBmI}BqSyFcIgCuHaCqDiAyQaGwIqCiEsAeEuAqBs@mC_AiC_AoG_CeIcDyKcEqJwD{HiCyAi@}J~@yBPqBRaDZ}C`@cDp@mD|@}D|AaDhB}HvG}G|JwGfJsBrC_CfCcDjDoFpE_DnBkKlFmLhEqLnDmFnAqLnCsCn@eIdBkXbGiPfEeXxIcObFgRxGeOxE_g@nOeS|DuQ`CyIr@yMrB{d@|IyFlA",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Mackenzie Avenue",
          "Colonel By Drive"
        ]
      }
    ]
  },
  "westboro": {
    "request": [
      -75.7549,
      45.3898
    ],
    "street": "Ravenhill Avenue",
    "paths": [
      {
        "seconds": 557.2,
        "meters": 5352.7,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlChM`EbJxCxFhBjXxIfDfA|VbIrWpIn`@pMty@jX`JpCnKnDxp@jTfNnEdZdJ|ThHpGlBzF~AvGjB~HtBxIzB|KnCpFlAzH`BbGfA`WdEbQvCvGtAbDx@hD|@vDfAvDpAnCbAtF`CdM|FhUfLr_@vQ~P~ItGlD`FjC~OtHvHtCzGpBpDx@pFtAtItB`EbAnLbCl\\|HHBhGvAfIjBl@NxI~B~Q`FrLzC~k@fQr\\lKpInCnLpDrk@jRte@lPfGjB|M~E~X`Jt@TjCv@zDdAzRpGpY~Il\\xJvXbI`b@pMjIjC`@LlH|BpEtA|@X|B|@bT~GtC|@bM|D~FnB|Af@~HdCbw@xWnYjJvAf@dIpCpJrD`Bh@xMhEn]`L~MlEnt@xUvo@xSbBh@xGxBlFdC`AZrk@hR|VdInZvJlIhCbErAzu@dVv{@jYrH|B``@rLjShGxAb@lFbB~FfBr@ThWfIfJvCt[`KhcAl\\hgA|\\n@RPDhGlBrHhCv@Vzs@rUxq@rTjh@pPdA^zG|BzFpBfA^hLdDjTzG~c@nNlKdDrh@jPzd@vNhGrBlYlJh\\hKdExAnh@fOlZnJfBj@rKxDjh@dRjj@~Q|Af@xHfCiA`Bi@|@kLjR{JbQ_HxM{N`Y_@v@uKtSsIpPyHnOaCnEu@rAgFnJuBnDwAzCcFvKyAtCeDrGuBdFlC|@tKpDfBv@`J|DzEtBpJdEhH|Cp[hNZNzIdDhNrDti@tNjRbFdAXnCr@qB`DeAbBgApBi@~@eW~d@oGuAir@eO",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Albert Street",
          "Scott Street",
          "Churchill Avenue North",
          "Danforth Avenue",
          "Roosevelt Avenue",
          "Ravenhill Avenue"
        ]
      },
      {
        "seconds": 598.2,
        "meters": 6093.2,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCmCfFkEvIoH~N]l@e@z@yDbH}CbG_Tv`@gApBo@dB}GfN{GfN_CxEmBxDmRp_@sAlCWd@{Sd`@sBvDkAxBaDhGiEhImHjNyAtCgAtByNbYkDzGmPz[_CtE{J|R}GzMaCbFkA`CyFnLcIlPuPd\\qAtCrCnBfCdBzKvFpKlFdZ~EhKdBv@NzGjAqBpDqFvKgMnVsJpQgK|SoCxFcCfFhGh@~MlAhFjAnbA`XpS~C|KdBlPzBnm@hMbXpD`aAnNni@`Jdz@xOjq@dMno@jMpm@vMvM~ChHzAh\\bI|\\bIxR`FviBtf@tM|Dx\\|JpUjHp`A~[le@rId[`HxNxD`wDxjAjE`@lBaDlVmd@`FgJrFjAx@PdZvGfVnF~YfGPDRDb^nHj^tGrE~@nQtDlEz@~A{CnByD\\q@fFeKbEz@~AVnE`A~EfAhFhAfK|BrMrCtGvA~IpBbJnBp[bHjCl@lCj@jE~@rGvArGvAfE~@nE`AlFhA|D|@buAhZdE|@|Dz@jDt@vDz@xDx@tFlAlCl@rDv@j`AtSfFhAtDv@vBf@rDv@tCn@~Dz@xJtBd`@dJfV|FxKhCt[nHlXrGbDv@pWvFn\\fHvGxA`GrAf~@bSz]nHtIxAlK|AtMjBvFz@bGhA`JlBhf@bKvN|CdDt@`UtDlr@fNtAXdH~AdHfBfBb@hTfFpe@lKxQ~DbtBxc@bHtA|x@xPljAtWv]pH|N~AlBHvGXlDHdHd@tFh@zLjBpE`A`LbC~EdAtDx@pc@rJnWvFpUjFvq@~NbH|AtEhA~Cv@nZjJxC~@gApBi@~@eW~d@oGuAir@eO",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Gladstone Avenue",
          "Rochester Street",
          "Highway 417",
          "Parkdale Avenue",
          "Tyndall Street",
          "Holland Avenue",
          "Byron Avenue",
          "Roosevelt Avenue",
          "Ravenhill Avenue"
        ]
      }
    ]
  },
  "rideau": {
    "request": [
      -75.69,
      45.4252
    ],
    "street": "Daly Avenue",
    "paths": [
      {
        "seconds": 276.6,
        "meters": 2550.6,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBmI}BqSyFcIgCuHaCqDiAyQaGwIqCiEsAeEuAqBs@mC_AiC_AoG_CeIcDyKcEqJwD{HiCyAi@}J~@yBPqBRaDZ}C`@cDp@mD|@}D|AaDhB}HvG}G|JwGfJsBrC_CfCcDjDuEmBmCiAuV{NwKwFqSmHqg@wJq\\uHq@OaB_@yDmA",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Mackenzie Avenue",
          "Daly Avenue"
        ]
      }
    ]
  },
  "campus": {
    "request": [
      -75.6831,
      45.4231
    ],
    "street": "uOttawa access road",
    "paths": [
      {
        "seconds": 478,
        "meters": 4162.8,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAqBhC{BrCaDbEyVx[a@h@eAtA{DkA{w@sVyHaCwq@aTsEwAqEwAim@}Qyc@_N{KgDgZcJgCw@_EsA_|@oXe\\gKeUiHmEuAaBi@wAe@ki@kPaW{HqEuAoe@yNsDiAeDeA{V}HaEqAsFeB_IcCqGqBkUkH_Bg@}]{KeA]{G{BcIuCcImCqBm@_d@sM}NmE}GsBcK{CgK}Cso@gQoKeDqV}Hyb@sMuEuAkc@iNoZeJyFkBePoFuAe@y@YeGwBoFkBmHkCmAc@kY{KkCaAuCiAgDoA}Am@cBm@iBq@{Ak@eC_A{JkDmDmAyKmD}PkFsf@sOkH_CaEuAmEuAsAc@cKcD{Ae@cRcGoM}DcXaJcWkIwFgB{CvD_TtWqBfC_FjGuCrD_QpTkB|ByOjRMPmCfD_BjB{AlBq@z@aVzZ]d@{KnN_LtN{GvIsBhCgMdPwAhBbEvA|NvEzHbCdQhF`EhA|A_BpEyFzFgH`LmNrK{MnEkFlBiBrBuC|KoNzKoNp@}@rC`ApZ|J",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Albert Street",
          "Slater Street",
          "Lyon Street North",
          "Laurier Avenue West",
          "Laurier Avenue East",
          "King Edward Avenue",
          "Marie-Curie Private",
          "Louis-Pasteur Private"
        ]
      },
      {
        "seconds": 479.5,
        "meters": 4039,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBUfAk@`AgAdAy@j@uAh@eY|IcRxFs]pK}Af@mAb@gCjAoBlA{EhE_D|DwVzZeArAoCdDsDdE{HlIgD|DeBpBwA~AoDlE{CpDuCnD}CxD_QjT_FfG_AlAYd@uBhDcIuCcImCqBm@_d@sM}NmE}GsBcK{CgK}Cso@gQoKeDqV}Hyb@sMuEuAkc@iNoZeJyFkBePoFuAe@y@YeGwBoFkBmHkCmAc@kY{KkCaAuCiAgDoA}Am@cBm@iBq@{Ak@eC_A{JkDmDmAyKmD}PkFsf@sOkH_CaEuAmEuAsAc@cKcD{Ae@cRcGoM}DcXaJcWkIwFgB{CvD_TtWqBfC_FjGuCrD_QpTkB|ByOjRMPmCfD_BjB{AlBq@z@aVzZ]d@{KnN_LtN{GvIsBhCgMdPwAhBbEvA|NvEzHbCdQhF`EhA|A_BpEyFzFgH`LmNrK{MnEkFlBiBrBuC|KoNzKoNp@}@rC`ApZ|J",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Elgin Street",
          "Laurier Avenue West",
          "Laurier Avenue East",
          "King Edward Avenue",
          "Marie-Curie Private",
          "Louis-Pasteur Private"
        ]
      }
    ]
  },
  "queen": {
    "request": [
      -75.697185,
      45.421283
    ],
    "street": "Albert Street",
    "paths": [
      {
        "seconds": 252,
        "meters": 2346.4,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAxAgBtNaQvHeJdBgCxDhAvl@zR",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Albert Street",
          "Slater Street",
          "Metcalfe Street",
          "Albert Street"
        ]
      },
      {
        "seconds": 261.2,
        "meters": 2244.3,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBaChCe@f@kXd[aD`BmCzAu@b@iBxAaMzLeB`BuFbFiBjBc@`@oBnBkVnZu@z@kDtD{AlBsMrPGH_IjJoB~BeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAxAgBtNaQvHeJdBgCxDhAvl@zR",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Lyon Street North",
          "Slater Street",
          "Metcalfe Street",
          "Albert Street"
        ]
      }
    ]
  },
  "champlain": {
    "request": [
      -75.673803,
      45.441594
    ],
    "street": "Champlain Avenue",
    "paths": [
      {
        "seconds": 536.5,
        "meters": 5044.2,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBmI}BqSyFcIgCuHaCqDiAyQaGwIqCiEsAeEuAqBs@mC_AiC_AoG_CeIcDyKcEqJwD{HiCyAi@o@WuPeGkHmCCA}Ak@yCiAn@cAtA{BzAkBvLgOfJsGpHmJ`EgFdCyCpk@et@vAiB|@iA~DaFlA}ApU{YdKoMrOyRtF}GzAsBaDcAaQoFi~Auf@uC}@sE_B{LyD{|@eYoV}HwDsAuCy@cW{IyNwEwC_AaFaBy_@_MyPqFwVcIuDoAaEoAqSuGmH_CaRaGyKkD}VaIoEwAmJcEwDaCcDmBoC}BwE_FyB{CoB_DsAyByAaCkB}CiDaIeAkCa@eAeAuDsAwEkVk~@iBuGiB_FoBeE}B_EqAgBmB{BcCwC}AiBMKmDaD{DcDwEiDgFeDgEcC{C{AoDiBqEkBeEcBuKiEaL}DyLmDaKmC}G_BeEy@{HyAwGgAmGaAoFu@mEi@sJcAyGo@oFc@eHi@}EWwH]}GUqHOaIKkDEmDCkTBsKBwE?wF?oE?iQ?}FEkFMq@CyDMkG_@qF]_Fa@sFk@cFq@qEw@qE{@_EaAgFwAqDkA}DwAoDwAkAe@aD{AwCwAuC_B}CeB{CeBwCsB_FoEyEeE_UaTkQyQmRgR}BaCaK_M{@cCo@u@{@cAyB{BuAcBkGyIyKoOkLePyCoDuCmDiBeCu@o@eDuCuAaASO{F_Es@g@i@c@mFmCs@]qDoB{EsAsHqB{Aa@m]gI_HgCeGsBsCaB{HkEyI_FoQ}JsLqG}DuBoBgAoAe@gD_BaF_Cm@UqMuE`A}CVs@rC{P",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Rideau Street",
          "Sussex Drive",
          "Murray Street",
          "St. Patrick Street",
          "Beechwood Avenue",
          "Champlain Avenue"
        ]
      },
      {
        "seconds": 829.8,
        "meters": 8286.6,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBgNyGoImCoFmBsB}@i@UqAw@o@e@[UiAeAm@w@e@_BIcB`ByErC_EjLmOlIwJva@ei@lC_DpGeIxDoFhEgHbE_HlDuH`GuNzAiEb@mAjVou@rOec@nFiSjCgQ^oLKuHo@eNWgFIqAKwBMsCa@gFg@cEwEgc@qAgM_BsQuAcPCSOiBwEkp@aAuLgCgZWuCkAiNwEyf@iF}a@_Fq`@_@eCU{BYoCSuByEyf@a@oGa@qGk@gJuAsO}@sJeEkc@IkAo@cHc@}Ek@{Fe@wE[cDu@{HmFik@}@oMyAcWeAgSw@uIi@uF_@{DoAoMeAiKi@uEq@sEk@yDkAaHiAqFmAsF}AeHqCgMkFuXkD}OUiAq@eDy@kDsFmOaBeCeDeEiEuF_DwD}C}DwCuD{AuBsAsBsAaC{@cBi@mAo@_By@}Bo@}Bi@uBa@sBW{BUwBQgCIoC?oCH}CH{BXmC^cCd@eCp@qBn@sBz@wBt@gBjAwBlAoBlEaIhE{HlB{ClC{D~DeGnGmJdSy\\fB{ChJoLtBkC`u@e~@pDo@hC[hCE|AVzAf@lA|Ap@dBN~CuAvCga@py@uQr_@qDnHeErIqB|DoOd[iBxD}EdKgClFoLtVaD`HuHbHeB`B}AhAeCpAwB~@}Br@uCt@eDl@qD`@_DXcDNeDD_DCqCGqEMsDMsEOeCGmDGiDCoEByDDsFNeWx@o]xE}UdD_UbDcNxBsLlBeLjBoMvBulNd`Coj@dJaSbDab@bJg[|EeLvB{EhAoEtA_DxAaDlBkCrBgCdCgDzDk@bCIdABfATf@Vd@vAfA`CpAlD~Ct`@lLlPzE^JjCx@vAb@l@RhDdAtThHnH`CfErA|MzCzJx@rH^~DCpEk@`DcA`As@dA{AdA}CoBwJwAiFqAcEuAkDoAgDsBkFoAgCkAiCcE{IoP_[sX_g@sPq[oD_G_LyQqA_CuCoF_B_DiFcKce@}}@kBsDgC}EaAmBqEiJIa@kCoKiVcb@oFiJsC}EkSu]iGqKcBuCwAcC_@q@{Z}i@uNwWm@gAYg@sMcV{IcPqFhAeATgDp@gZjGqDt@ob@zI{s@bOeB^}AZcLoSaE~@aATOB_^fIwt@xO]HkAVcDp@qCl@QDe@JozAj[gGpAyOhDyWzF{n@jMuY~F{Dv@i]hHcsAxXYFq{@jQgCh@}Dx@gOrB_PxBuFt@{KtA}Gz@gH~@if@dG_fA`NcEb@sDf@yAPwFt@ax@dK{@iCSo@uToo@M[i@gBw^|DaNxAyC\\kTbCqQ`GsAfAiA~@uCmDiBeCu@o@eDuCuAaASO{F_Es@g@i@c@mFmCs@]qDoB{EsAsHqB{Aa@m]gI_HgCeGsBsCaB{HkEyI_FoQ}JsLqG}DuBoBgAoAe@gD_BaF_Cm@UqMuE`A}CVs@rC{P",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street",
          "Pont du Portage Bridge",
          "Boulevard Maisonneuve",
          "Boulevard Fournier",
          "Autoroute de la Gatineau",
          "Pont Macdonald-Cartier Bridge",
          "Boteler Street",
          "Sussex Drive",
          "John Street",
          "Charles Street",
          "Crichton Street",
          "Vaughan Street",
          "MacKay Street",
          "Beechwood Avenue",
          "Champlain Avenue"
        ]
      },
      {
        "seconds": 850.6,
        "meters": 9998.6,
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaCvC}[h`@uG~Hg@n@iArAqA`Ba@`@oYt]cBpBgBvBuGnIwSlVeFhGoItKeJrLiBlB_BfBeJtKaRnT{@bAsDlE_\\n`@gBvB}ApBsLvNyOnRe@h@kBvByQpToFrGoB`CoAzA{AjBmNvPwQrTsLtNc_@`d@{OnRoB~BgBvBeMjOwKtMoAzAsA~AiJbLmKhMcItJcLdNwA`BaBpBgFhGgFlGiArAuAbBwF|GsJjLwBjCyGjEqDlE_Xr[yCp@}BRaDBiA_@_QqFip@wSg\\kKiDaAwGoBgMeIeJaEqfA{a@qJkDiOiF}h@oRmwAq\\ax@kQmr@iQ{VuHECwFiB}FmBEAyd@gPanFonBmIyCusAof@_EyAkN{EyZ_KyRsFiRoEun@{L_JqAwKuAcJcAwEi@uHo@mKaA_Ku@oIi@oIa@qI_@{IYoHQ_HKiIG{IEcV\\kf@hAop@|Dw[zBmf@hDkLz@}DRkQ~@}AHoNn@}ITuJToKJgLHiLAsLQ{HMuKUcNa@iNe@cKi@si@kB}e@I}]k@sf@i@{j@kAkXWoXt@uGb@uG|@yEx@uElAaElAkDpAmE|AqDnB{CdBaHhFqNvJkKzFmD|AsFrB}KxA{Gd@aGRuj@vAsDFsIZc@aDsAcROcGFeJv@sUx@gWh@iOb@cOl@{WX_LfBy`@l@sJr@mHX{A`@mBv@cEpBoHzBsH~O}^fCkDpCaDlCuClCyCrHyGvHkF~CqBpEoCnFqChGyCjEqCnGyClY}J~OoEjVqHxUeHzQiFfFyA~E{AhEuAnEcBvD_BdDwApDoBvC_B|@e@~DyBvB_B`FsD`DcChB{A|@w@xCuCjDoD~C{DfCiDhBuCdB_DjBsDzAoDlAyC|A_EjAmEzAkI|@qGp@wDr@sEFc@Z{Bd@yCb@oC`EkW~BeO|My}@zAcL~AePpDo`@VsC`@eDTmBl@kGh@}DJu@nAaGbTu}@tGcWfCwK`ByHjBgJtFu[jEwX`EySj@wCZkBXyAf@iCtBmKjDuQpB{Kd@_HvBeKfCcKbBaGnBqGpCcHnBqEnF{I|BiEbCmE`G_JfOcUhMqMxMwMr@w@~DkElEiDdAw@nMsJhLyI~DqCvByAvHmE~NgJtFoDpYaPfZoNlR{HlN{F`CaAzB}@nC_AvRwG~EiBnDgAlJuC~MuDdQkEhQkEdR_E~RqDzAWrIsA|HoAxQaCxRaC~WqCv]yCvtCeS|NgAhCSl[aC|NqAxWmCjPyB~UuCxHmArCk@|C}@rDiArBi@lFaCyB{BuAcBkGyIyKoOkLePyCoDuCmDiBeCu@o@eDuCuAaASO{F_Es@g@i@c@mFmCs@]qDoB{EsAsHqB{Aa@m]gI_HgCeGsBsCaB{HkEyI_FoQ}JsLqG}DuBoBgAoAe@gD_BaF_Cm@UqMuE`A}CVs@rC{P",
        "via": [
          "Vimy Place",
          "Booth Street",
          "Albert Street",
          "Slater Street",
          "O'Connor Street",
          "Isabella Street",
          "Highway 417",
          "Riverside Drive",
          "promenade Vanier Parkway",
          "Vanier Parkway",
          "Beechwood Avenue",
          "Champlain Avenue"
        ]
      }
    ]
  }
};

export const walks: Record<string, {duration: number; distance: number; path: string}> = {
  "bridge-rideau": {
    "duration": 179.4,
    "distance": 224.4,
    "path": "n{sjoCgwmsuAvGcIPqAqCcA`AgAzDwEfKkM`KeLdD}DhBwBrLmN`D{D`@a@r@YdCGlT`HhErA"
  },
  "bridge-market": {
    "duration": 578.8,
    "distance": 723.6,
    "path": "n{sjoCgwmsuAvGcIPqAqCcA`AgAzDwEfKkM`KeLdD}DhBwBrLmN`D{D`@a@r@YtCaEhBiCnWm[`CkCvAgC{C_A|Zw^dEtAf\\zKr@u@NOhAkAx@{@jBuBHMjAsAdZg^Z]vA_BgCaB`B}AdAaAtCmDpf@yn@Du@i@WvBuClBkCcCcDaAqArCiDdMeO|AoB"
  },
  "arts-rideau": {
    "duration": 632.2,
    "distance": 790.5,
    "path": "r~}joC{ohsuA`@IdDoDXs@[kCiBwC|GkI\\Y`@Sh@OiAc@eCaA{Ai@{Ak@kBq@aC}@aA_@yJcJmGcHyAqAoEsDsA{@aB_AkBaAeBq@qAe@{Ai@sCy@uFoAkBc@{C}@cCu@mCeAaCiAyC{AmDeBiIgEaCcCL}@wdAu]y\\aLsC}@d@e@n@}@`D{DjAwAwgB_l@{DgAp@s@|DpAzARxAeB`M{N|SeWXg@`DpArD`BdCGlT`HhErA"
  },
  "arts-parliament": {
    "duration": 644.9,
    "distance": 806,
    "path": "r~}joC{ohsuA`@IdDoDXs@[kClMkO`@e@hAyAzAiBJOvWe]fByBvBgCtXu\\n@s@zAeBrBaC`BwAzo@aSff@qOhF{A~AqA^mAzAA~ALr@Pf{@|Xp@PfA_BzAoBtBgC`AZ`EtAf@q@TYtTjBdC|@lC`AfDd@`AkAbAmA`AkA`l@xRfB^xASlR_VpA_BxAgBvBt@|DnAzBkCjBwB|@eAnCv@b@JbBb@hAVpCZh@BxAFnDA~Fc@"
  },
  "arts-market": {
    "duration": 860.8,
    "distance": 1072.8,
    "path": "r~}joC{ohsuA`@IdDoDXs@[kClMkO`@e@hAyAzAiBJOvWe]fByBvBgCtXu\\n@s@zAeBrBaC?kAV}@v@w@lC{@{BeDsAqBc@s@_@m@dBeRqCaE}AoBd@{OA{FAeAUmKbAaBsDaAcC{B?aBPsGFkDo\\}LwF{Be@k@{FyA{Ae@cBk@b@a@Xc@d@k@mGsEsAgC{FmIo@{@`SsVcEoAwFqBvCqDrCqDg@MsScG|EkGp@}@gQeFvOeSDwE`KuNb@g@kEyAqGsBqPwFoTiHb@g@p@{@RYzBwBsBq@aBw@yAs@SMc@?cA_@oMmE}HaCaCq@cCcDaAqArCiDdMeO|AoB"
  },
  "parliament-parliament": {
    "duration": 151.9,
    "distance": 189.9,
    "path": "~knkoC}vlsuA??SdCGrCJhAeLtA[aAkIv@UmEgCQp@iAj@iAnD}KG_AM][i@e@i@q@g@mEqAWGeGmBeAg@aEuBcB`AgCxAkAv@qAv@kBv@gB`@yB^??"
  },
  "rideau-rideau": {
    "duration": 26.4,
    "distance": 32.8,
    "path": "`bwjoCkdpsuAxDlA`B^oDzBcF_B"
  },
  "arts-campus": {
    "duration": 824.5,
    "distance": 1028.8,
    "path": "r~}joC{ohsuAyDv@gM`O_@`@qAxAoAhBi@t@wATmE{AmIeCeEwA_DcA_EZia@qLqAi@mAg@sH}CgAg@eA]gBqAaA[wKkDmNoEwo@sRaFB{AoAgBgBsRgGy@WiqAu_@gWcHeBk@cLqDaAUgAMyAKwAGcAIwASqAYeA]yAq@}EaCsFiCo@c@k@i@m@y@U[s@s@m@e@gAk@wB}@kGcCoEiBoAe@aASoAKkAEcEeBcBu@cBs@e@Wy@g@UfAa@fAaDbG}Bm@s@QqBi@yCcAkCw@sGiBgCbDmDw@qGiBeCs@sDeAoDeAu@`A_G~HkB[iIf@eJj@o@l@sVyHmFcB{@mAqB`BoBbB_CzCkEwAwAFqCm@mDrCaGpGcFbA_CbC}DxEcClCwBGaACGC"
  },
  "arts-elgin": {
    "duration": 515.6,
    "distance": 644.6,
    "path": "r~}joC{ohsuAyDv@gM`O_@`@qAxAoAhBi@t@wATi@n@_MnOeEjFmAlBGn@qA`BqA`Be@r@mUtZgBv@yAjBgBtBu@R_@b@kGtHmNpQ@VLJiBhBeAjAs@T_@RWZq[f`@?TBNaAhAoAvAk@Pe@`@cDdE}KzMaIpJCXPVyAjBsAdBo@H[Ls[~_@B^Pd@pQvFrc@jN}@`AgAtAmA|A"
  },
  "queen-market": {
    "duration": 943.5,
    "distance": 1176.2,
    "path": "`aekoCemhsuAwl@{RrBiCuAq@oA]oE{An@[\\UzAoBhS{ULe@hB_CbBwBq@EiFeBk`@mMuHaCmNoEsFiBkUuHmKqDsAcA?kAV}@v@w@lC{@{BeDsAqBc@s@_@m@dBeRqCaE}AoBd@{OA{FAeAUmKbAaBsDaAcC{B?aBPsGFkDo\\}LwF{Be@k@{FyA{Ae@cBk@b@a@Xc@d@k@mGsEsAgC{FmIo@{@`SsVcEoAwFqBvCqDrCqDg@MsScG|EkGp@}@gQeFvOeSDwE`KuNb@g@kEyAqGsBqPwFoTiHb@g@p@{@RYzBwBsBq@aBw@yAs@SMc@?cA_@oMmE}HaCaCq@cCcDaAqArCiDdMeO|AoB"
  },
  "queen-elgin": {
    "duration": 690.1,
    "distance": 862.5,
    "path": "`aekoCemhsuAwl@{RoBbCu@LcHlIyM~O@j@yAjBaC|Cq@Lkd@`j@El@k@r@mA|AeApAu@~@uAXeMvNgIzJ_@l@eAxA}AvBs@`@kXd\\{Bw@eDcAi@VgArAkB|BY^_E~E{FfHkJvKc@h@}AdBqA`Bg@f@oZt^w@jAkAbBeBjBo\\pa@o@N{AvB{AdBiPjSiIpJgAnAw@@mA[oJuCwh@cP}@`AgAtAmA|A"
  },
  "campus-campus": {
    "duration": 87.1,
    "distance": 108.7,
    "path": "jfijoCw{ksuAqZ}JzFaHxAEzB`AlZdJ"
  },
  "canal-elgin": {
    "duration": 933.3,
    "distance": 1167,
    "path": "lqpjoCc~isuAxFmAzd@}IxMsBzHyBzc@sJ]c@KMm@u@lBoA\\cAcLkD}HsBhAwAfWbHhqAt_@x@VrRfGfBfBzAnAJfAr@NdHn@x@d@Lv@MfC@p@@`@d@tAxPbYxAlChCpDr@rCv@bDCzASn@mSvVoAhAwFzAiGdH}DrDoExEjCr@vAb@z@h@j@v@|HtHpMdNA`Ad]lKpJ|BbBTzAH}@hC_AtBBp@Ep@]j@_Xj]a@n@{AfBkAtAC\\Q^{QnSoJzKaALeAlA{AhBdD`BxCvAs[~_@B^Pd@pQvFrc@jN}@`AgAtAmA|A"
  },
  "market-market": {
    "duration": 29.4,
    "distance": 36.6,
    "path": "xt|joCiwwsuA|C`AqAtAA`@[f@cBjB}CzD"
  },
  "queen-rideau": {
    "duration": 723.7,
    "distance": 904.8,
    "path": "`aekoCemhsuAwl@{RrBiCuAq@oA]oE{A}AQqZeJmv@uVgBm@mWoI}Bq@KOAUmCk@aCc@iB[}Ba@qDy@e@f@a@Vg@PsD@yNMqFU{LcAgFs@qFqAoOsEoNyEgN{E}OaFmn@sS_SmHf@WtN{Cv@PrHwBnNsEbMuGvIqG`A_A`AaAz@{@x@}@uV{NwKwFqSmHqg@wJq\\uHq@OoDzBcF_B"
  }
};
