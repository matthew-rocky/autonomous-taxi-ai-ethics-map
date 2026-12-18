// OSRM driving and walking paths for the Ottawa simulations, encoded as in ottawaRoutes.ts.
// © OpenStreetMap contributors, ODbL 1.0 — https://www.openstreetmap.org/copyright
import type { roads, walks } from "./ottawaRoutes";

export const extraRoads: Record<string, (typeof roads)[string]["paths"]> = {
  "arts": [
    {
      "seconds": 260.4,
      "meters": 2461.7,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Elgin Street"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAmEuAwSoGqGoBq]qKwa@qM_OsEkA_@oImD{CpDuCnD}CxDzBdChBvCZjCYr@eDnDa@H"
    }
  ],
  "bridge": [
    {
      "seconds": 369,
      "meters": 3448.8,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Mackenzie King Bridge",
        "Waller Street",
        "Daly Avenue",
        "Nicholas Street"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAmEuAwSoGqGoBq]qKwa@qM_OsEkA_@oImDcGgDiCsCkTqP}FoEgF{DuCgBkBcAoCsAgCcAmCeA}a@mNmLwDoTwHe~@wZcQyFyCeAwi@gQ{e@sP}JsDgNmF_GsBgDeA_Bi@uE{AeHyB_J_CuDuAyCkBGsDDsEBsETwDTcDhB{GnDoHhBcDrEiI`BoDlDhAbD`A`QvFhGpBpBp@`EpArEvAf]pK`Ct@dFpBwBhC[\\mTpWmCbDsH|IwAbBmEjFiBxB{AfB}AlBqFrGzCfApCbAQpAwGbI"
    }
  ],
  "market": [
    {
      "seconds": 376.2,
      "meters": 3429.7,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Elgin Street",
        "Rideau Street",
        "Sussex Drive",
        "Clarence Street"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAmEuAwSoGqGoBq]qKwa@qM_OsEkA_@oImDcGgDvDyEzF{G`FcGjAyAdD}DfD_E`FcG`S}Uv@_AxEqGfBaCd@cCr@c^LkE@qBJmJGe@{@sGYeC]yAoBoEoFuJeIcDyKcEqJwD{HiCyAi@o@WuPeGkHmCCA}Ak@yCiAn@cAtA{BzAkBvLgOfJsGpHmJ`EgFdCyCpk@et@vAiB|@iA~DaFlA}ApU{YEmCCy@Us@g@q@}AgAiSkG_YcJ_QuFwPsFsIkBuAc@mCy@mDgAaF}AcEwAgXkJaBi@}CaA"
    },
    {
      "seconds": 457.5,
      "meters": 3890.8,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Wellington Street",
        "Mackenzie Avenue",
        "Daly Avenue",
        "Nicholas Street",
        "Waller Street",
        "Besserer Street",
        "Dalhousie Street",
        "Clarence Street"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoBeGmBaGaBaDcAaM}D{`@}N{GgD_GoB_UoHc\\sKoDmAgWeIie@gPqf@mPaMcEoFgB{GyBgbAm[mJwCq\\mK}E}A{ToHk{@eYm`@sMoEyAwFAkS}GsNiEcHyBkDgAsNoEu@QeBe@{HsBmI}BqSyFcIgCuHaCqDiAyQaGwIqCiEsAeEuAqBs@mC_AiC_AoG_CeIcDyKcEqJwD{HiCyAi@}J~@yBPqBRaDZ}C`@cDp@mD|@}D|AaDhB}HvG}G|JwGfJsBrC_CfCcDjDuEmBmCiAuV{NwKwFqSmHqg@wJq\\uHq@OaB_@yc@sNuDgAwBhC[\\mTpWmCbDsH|IwAbBmEjFiBxB{AfB}AlBqFrGiC`DwBbCwGtIkNzSwGrKg@r@e@z@y@pA{A|BoFkB~AcCj@aA`@w@x@kB~@qC|@qCpAyGj@{GAgCc@yGYmDu@qGgEk]e@uEKqCGsDDsEBsETwDTcDhB{GnDoHhBcDrEiI`BoDnAkCbIiPnCkH`CiI~EpAxE|AjWjItDnAdGnBvBmCtY{^`CaDnDgEzC{DnGmItC}DDE`M_PnBgCrBiCvRkVzCwD`QkTxBqCxBoCjCoDjHwJpOiSh@s@jBwBxDnAhaA~Z"
    }
  ],
  "rideau": [
    {
      "seconds": 341.8,
      "meters": 3198.7,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Elgin Street",
        "Rideau Street",
        "Mackenzie Avenue",
        "Daly Avenue"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAmEuAwSoGqGoBq]qKwa@qM_OsEkA_@oImDcGgDvDyEzF{G`FcGjAyAdD}DfD_E`FcG`S}Uv@_AxEqGfBaCd@cCr@c^LkE@qBJmJGe@{@sGYeC]yAoBoEoFuJeIcDyKcEqJwD{HiCyAi@}J~@yBPqBRaDZ}C`@cDp@mD|@}D|AaDhB}HvG}G|JwGfJsBrC_CfCcDjDuEmBmCiAuV{NwKwFqSmHqg@wJq\\uHq@OaB_@yDmA"
    }
  ],
  "parliament": [
    {
      "seconds": 279.6,
      "meters": 2387.9,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Bank Street",
        "Parliament Road"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@rBmCfAsAnU_Y`BoBjCeDbYi\\hB_CpCuCn[c`@d]wa@dDqD~CiD`GgHxAeBhRiV\\c@|CeEzA_DLWjEkGqDoAoBq@oP{EaF_CyBuAkByAgAwAaAmB]{AQ{@KiAFsCReC"
    }
  ],
  "campus": [
    {
      "seconds": 580.8,
      "meters": 4915.4,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Somerset Street West",
        "Elgin Street",
        "Laurier Avenue West",
        "Laurier Avenue East",
        "King Edward Avenue",
        "Marie-Curie Private",
        "Louis-Pasteur Private"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCmCfFkEvIoH~N]l@e@z@yDbH}CbG_Tv`@gApBo@dB}GfN{GfN_CxEmBxDmRp_@sAlCWd@{Sd`@sBvDeDsBaBcA]SuKaGmCoAgDuAaBk@yFoByEaB{UiHcNwDoSuFYGsAYoDu@_HqAi@KkRoD{VyEcBc@qJoC{C}@mC{@{JaDyDmA{@YyBs@uC_AqDiAiDgA_DcA_F_BiSkGiBk@}Ae@{@WmC{@oCy@uC}@oC{@{Ai@u@]}BwAgE}A_G_BaDeAaCy@uHgCgqAcb@aBg@oC{@wMaE}McEiQoFoDgAsk@iQcBg@iCy@{e@eOuEyAie@}NwAe@}CaAcDgAqXwIcHyBuC}@iNmEo]cKsDoAmDkAaCs@wMeEe@OaBg@qDiAeEsAwSuGmxAic@{LsDoEsAaEoAcW_IwHaCw_A{YyO}EsDiAiBk@oBq@sd@gNuIkCuBo@{T}GoNiEa@MaTsG_D_AsDkAwSwGq]yKk`@aMwZsJmEwA|AmBlA}AnGeIhQqSp@y@hAuAvAeBbVcZjFqG|@yABsDtC{EnEmHfDgFtByCrAuBtBmCjBqB`IuJ~HaJbIiKpAmBjBcC~BoDdB_D`BaDrBqEp@yAx@}ArAgCcImCqBm@_d@sM}NmE}GsBcK{CgK}Cso@gQoKeDqV}Hyb@sMuEuAkc@iNoZeJyFkBePoFuAe@y@YeGwBoFkBmHkCmAc@kY{KkCaAuCiAgDoA}Am@cBm@iBq@{Ak@eC_A{JkDmDmAyKmD}PkFsf@sOkH_CaEuAmEuAsAc@cKcD{Ae@cRcGoM}DcXaJcWkIwFgB{CvD_TtWqBfC_FjGuCrD_QpTkB|ByOjRMPmCfD_BjB{AlBq@z@aVzZ]d@{KnN_LtN{GvIsBhCgMdPwAhBbEvA|NvEzHbCdQhF`EhA|A_BpEyFzFgH`LmNrK{MnEkFlBiBrBuC|KoNzKoNp@}@rC`ApZ|J"
    }
  ],
  "westboro": [
    {
      "seconds": 581.8,
      "meters": 5605.9,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Somerset Street West",
        "Wellington Street West",
        "Holland Avenue",
        "Byron Avenue",
        "Roosevelt Avenue",
        "Ravenhill Avenue"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCmCfFkEvIoH~N]l@e@z@yDbH}CbG_Tv`@gApBo@dB}GfN{GfN_CxEmBxDmRp_@sAlCWd@{Sd`@sBvDnDjAt@TtE~@lRzDbr@lNrDr@vCl@`RtDtCj@`i@nKrPdD|FjAbQnDlB^v@PpJnB`FbAvEbAvNxCpAVhCj@fL`ClCh@fJfBfMdCp@NhNpCjTjE|w@zOlE~@feA`TnXtFhGrAdDr@rE`AhB\\xDv@vDv@fCf@dCf@pCj@pCh@ja@tHn^jHxAZhEz@`FbAz@Rz@P~Dx@pCj@fE|@bEx@|Cn@hATrCl@tBb@~EdAvBb@vGtAvE`AvBd@lB`@jZjGrF`AhGpA|EfBxA|A^`@~PpQbCjC`SfThOdPnH~HfBvBpBlBHJbJpJjFtFn@r@d@d@hAlAjAnAtAvAjAnApLdMnCrCdQnQpArAzCfCrAfA`^vZrOlLdZvVxFxDbDtB~BpAn@^vGtD|@n@fGxDjIdFnHhEnAx@zElCp@\\vUzIrg@zNhFzA~QlF`EjA`FrAtD`AhD~@~Cz@zBl@dQvEbFtAnKvCry@~Sb]zIv@RxCv@lO|DfFpAsAhCcEbI{@bBoBvD_l@~hAoBzDoCdFbEz@~AVnE`A~EfAhFhAfK|BrMrCtGvA~IpBbJnBp[bHjCl@lCj@jE~@rGvArGvAfE~@nE`AlFhA|D|@buAhZdE|@|Dz@jDt@vDz@xDx@tFlAlCl@rDv@j`AtSfFhAtDv@vBf@rDv@tCn@~Dz@xJtBd`@dJfV|FxKhCt[nHlXrGbDv@pWvFn\\fHvGxA`GrAf~@bSz]nHtIxAlK|AtMjBvFz@bGhA`JlBhf@bKvN|CdDt@`UtDlr@fNtAXdH~AdHfBfBb@hTfFpe@lKxQ~DbtBxc@bHtA|x@xPljAtWv]pH|N~AlBHvGXlDHdHd@tFh@zLjBpE`A`LbC~EdAtDx@pc@rJnWvFpUjFvq@~NbH|AtEhA~Cv@nZjJxC~@gApBi@~@eW~d@oGuAir@eO"
    }
  ],
  "canal": [
    {
      "seconds": 373.8,
      "meters": 3489.3,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Elgin Street",
        "Rideau Street",
        "Mackenzie Avenue",
        "Colonel By Drive"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAeDeAyg@cP{ZwJwIoCmIuCiZiK}CeAqEyA}m@kSs_@eMci@gQ{C}@cDkAe^mLqC_Aon@mSsE{A_TaHuE{AaEuA}ZeKqpAsb@kDiAmEuAwSoGqGoBq]qKwa@qM_OsEkA_@oImDcGgDvDyEzF{G`FcGjAyAdD}DfD_E`FcG`S}Uv@_AxEqGfBaCd@cCr@c^LkE@qBJmJGe@{@sGYeC]yAoBoEoFuJeIcDyKcEqJwD{HiCyAi@}J~@yBPqBRaDZ}C`@cDp@mD|@}D|AaDhB}HvG}G|JwGfJsBrC_CfCcDjDoFpE_DnBkKlFmLhEqLnDmFnAqLnCsCn@eIdBkXbGiPfEeXxIcObFgRxGeOxE_g@nOeS|DuQ`CyIr@yMrB{d@|IyFlA"
    }
  ],
  "queen": [
    {
      "seconds": 282.6,
      "meters": 2560.6,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Lyon Street North",
        "Laurier Avenue West",
        "Metcalfe Street",
        "Albert Street"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAqBhC{BrCaDbEyVx[a@h@eAtA{DkA{w@sVyHaCwq@aTsEwAqEwAim@}Qyc@_N{KgDgZcJgCw@_EsA_|@oXe\\gKeUiHmEuAaBi@wAe@ki@kPaW{HqEuAoe@yNsDiAhAuAr@y@~e@_l@hC}CxAgBtNaQvHeJdBgCxDhAvl@zR"
    }
  ],
  "elgin": [
    {
      "seconds": 365.1,
      "meters": 3082.9,
      "via": [
        "Vimy Place",
        "Booth Street",
        "Albert Street",
        "Slater Street",
        "Lyon Street North",
        "Laurier Avenue West",
        "Elgin Street",
        "MacLaren Street"
      ],
      "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@cBi@}@Wgn@gS{S}GuPqFyDoAqBhC{BrCaDbEyVx[a@h@eAtA{DkA{w@sVyHaCwq@aTsEwAqEwAim@}Qyc@_N{KgDgZcJgCw@_EsA_|@oXe\\gKeUiHmEuAaBi@wAe@ki@kPaW{HqEuAoe@yNsDiAeDeA{V}HaEqAsFeB_IcCqGqBkUkH_Bg@}]{KeA]{G{BkAxBw@zAaKdQiFnHgDvE}MpP{IrKaBpBcBrBcBrBaL~MaHnIyAdBeAn@aDlB}@xAkFpGcVbZwAdBiAtAq@x@iQpSoGdImA|A}AlBkB|BiPxRoKhMoAfB~DjAxRdGrc@dNgAtAmA|A"
    }
  ]
};

export const extraStops: typeof roads = {
  "wellington": {
    "request": [
      -75.706157,
      45.419918
    ],
    "street": "Wellington Street at Lyon",
    "paths": [
      {
        "seconds": 116.2,
        "meters": 1035.4,
        "via": [
          "Vimy Place",
          "Booth Street",
          "Wellington Street"
        ],
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEaGuBsEoBiAg@cGcCg@UqGsCgAm@aB}@iIiFoC_CuDqDmBgB}BqCaCcDcBoCYk@aB_DkBgEcEiJoFaMqEaI{A_CoBgC{BeCaC_CqCcCmCyBsEyCm@_@_DkBcEuB_FyBMGeFwBec@sHMAyDq@IAmEm@wAO{BWqFYKAwHSK?qH@gKh@oLn@yLnAeJbAeIr@kGZqGJaHEmFMkHa@eGq@yFgAwIqBaF{AcGiByNmEaJwC_Cw@oKmDuC}@}C_AqCcAiC}@sV_IoAa@mC{@cQuFiZuJkGoB"
      },
      {
        "seconds": 207.2,
        "meters": 1756.7,
        "via": [
          "Vimy Place",
          "Booth Street",
          "Albert Street",
          "Slater Street",
          "Bay Street",
          "Wellington Street"
        ],
        "path": "pijloCop_suAgK_Bwl@gIiAQcAMuEw@wQ``@k@rAc@|@iA~ByBfEuA|Be@v@yDnHmG~LgC~EiGhMkJ`ReUlf@gErJoOb[wLpU_OfWs@fAcC|AiFlCoFeBwKsD_`@}LqUwHiEwAuC_AeBk@mO}EgAc@mFwBo@U}BuAc@[mCaCwEoEeE_FgGaIwF_IaA_BeRwWgL_JwC}BgAy@gGqDuFkCmGcCgH}Bi`@uKaCw@uFqBwFkB{Ag@wy@qXgImCkGsBuc@}N}i@sQm@ScBm@fBmBfTsV~BsC`CmCxBoCf@k@lLcNtHaJfDyEdDuDrU}YpCeD|FaHpM_PfCyCV[b@g@\\_@vBeCiC}@sV_IoAa@mC{@cQuFiZuJkGoB"
      }
    ]
  }
};

export const extraWalks: typeof walks = {
  "wellington-parliament": {
    "distance": 749.7,
    "duration": 601.8,
    "path": "xqvkoC{wesuAzBuCvAuBeBk@mImCaF{Aiv@yUoBo@ev@cWaCy@gDkAuAIicBck@oJaDkAg@eF}AoH_CpAuBiBeGGsCiDu@}z@wWzAaBcCy@\\IRK\\W~PiSPSbDwDhEeFzG_In@aA\\aAt@cC`AcD?e@g@_@iHcCcPaFkAv@qAv@kBv@gB`@yB^??"
  }
};
