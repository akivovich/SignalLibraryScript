include "zmv_common_library.gs"

//#region ZmvBaseWRLibrary ==========================================================================
// Common behavior of the semiauto/depo signals with W (WR, WRW) or Yf (YR) lenses.
// The signal lenses states are provided by the extensions (see ZmvExtesionFactory.CreateSet).
class ZmvBaseWRLibrary isclass ZmvBaseLibrary
{
	//#region State =============================================================================
    bool m_bDepo;
	//#endregion
	//#region  Debug ============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvBaseWRLibrary::"+method+":"+m_signal.GetName()+":"+s);
    }
	//#endregion
	//#region  Properties =======================================================================
	// The signal without B lense works in autoblock mode only
    void RestorePropertiesInEditor()
	{
		inherited();
        if (!m_bContainsLenseB)
            m_bAutoblockProp = m_bAutoblockCurrent = true;
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all)
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);
        inherited(soup, par, all);
		if (!m_bContainsLenseB and (all or par == "autoblock"))
		{
            m_bAutoblockProp = m_bAutoblockCurrent = true;
		}
    }

    void SetPropertiesInt(Soup db)
    {
        inherited(db);

        if (!m_bContainsLenseB)
        {
            m_bAutoblockProp = m_bAutoblockCurrent = true;
        }
        if (m_bDebug) Print("SetPropertiesInt", "m_bAutoblockProp="+m_bAutoblockProp);
    }
	//#endregion
	//#region Editor HTML =======================================================================
	string GetModeContentForEditor(StringTable ST)
    {
        if (!m_bContainsLenseB)
            m_bAutoblockProp = m_bAutoblockCurrent = true;

        string repeater = getModeString(ST, m_bRepeater),
               title = ST.GetString("signal-modes-title"),
               res = GetPropertyTitleHTML(title) +
                     GetPropertyHTML(/*name=*/ST.GetString("signal-repeater"), /*value=*/repeater, /*valueId=*/"repeater", /*allPref=*/"title");

        if (!m_bRepeater)
        {
            string modeSemiauto = getModeString(ST, m_bSemiAutoProp);
            res = res + GetPropertyHTML(/*name=*/ST.GetString("signal-semiautomath"), /*value=*/modeSemiauto, /*valueId=*/"semiautomat", /*allPref=*/"");
            if (m_bContainsLenseB)
            {
			    string modeAutoblock = getModeString(ST, m_bAutoblockProp);
			    res = res + GetPropertyHTML(/*name=*/ST.GetString("signal-autoblock"), /*value=*/modeAutoblock, /*valueId=*/"autoblock", /*allPref=*/title);
            }
        }

        return res;
    }
	//#endregion
    //#region Main process ======================================================================
	public bool IsShuntMode()
	{
		return true;
	}

	bool IsMainRoute()
	{
		return false;
	}
	//#endregion
	//#region Lenses state ======================================================================
	int  GetCurrentSpeedLimitByLensesState()
	{
		if (m_nLensesState != ZmvSignalType.R and !m_bPS)
        {
            if (m_bDepo) return 20;
            return 40;
        }

        return inherited();
	}

	bool ShouldShowAutoblockLenses(int nLensesState)
	{
        if (m_bContainsLenseB) return inherited(nLensesState);
		return true;
	}

    int  GetSignalStateByLensesState()
    {
        if (m_nLensesState != ZmvSignalType.R and m_nLensesState != ZmvSignalType.RY and !m_bPS)
		{
            if (m_bDebug) Print("GetSignalStateByLensesState","YELLOW");
			return m_signal.YELLOW;
		}

        return inherited();
    }
	//#endregion
	//#region Extensions =========================================================================
	// Route type when there is no path marker. Signal types override it.
	int/*ZmvExtensionType*/ GetUseExtensionType()
	{
		return ZmvExtensionType.UseShunt;
	}
    //#endregion Extensions
	//#region Init ==============================================================================
	public void Init(ZmvSignalInterface signal, Soup config)
    {
        inherited(signal, config);
		Soup options = config.GetNamedSoup("extensions");
		m_bDepo = options.GetNamedTagAsBool("depo", false);
        if (m_bDebug) Print("Init", "depo="+m_bDepo+",m_bCanUseSemiRY="+m_bCanUseSemiRY);
    }
	//#endregion
};
//#endregion
//#region ZmvWRLibrary ==========================================================================
class ZmvWRLibrary isclass ZmvBaseWRLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWR::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "WR"; }
};
//#endregion
//#region ZmvYRLibrary ==========================================================================
class ZmvYRLibrary isclass ZmvBaseWRLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYR::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "YR_DEPO"; }
	//#region Extensions =========================================================================
	// Route type when there is no path marker. Signal types override it.
	int/*ZmvExtensionType*/ GetUseExtensionType()
	{
		if (IsDebug()) Print("getRouteType", "m_nextMarker.IsMain()="+m_nextMarker.IsMain()+",m_nextMarker.IsTurn()="+m_nextMarker.IsTurn()+",m_nextMarker.IsManeuver()="+m_nextMarker.IsManeuver());
		return ZmvExtensionType.UseYf;
	}
    //#endregion Extensions
};
//#endregion
//#region ZmvWRWLibrary =========================================================================
class ZmvWRWLibrary isclass ZmvBaseWRLibrary
{
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWRW::"+method+":"+m_signal.GetName()+":"+s);
    }
	string GetSignalTypeId() { return "WRW"; }

	//#region Extensions =========================================================================
	// Route type when there is no path marker. Signal types override it.
	int/*ZmvExtensionType*/ GetDefaultUseExtensionType()
	{
		return ZmvExtensionType.UseWW;
	}

	int/*ZmvExtensionType*/ GetUseExtensionType()
	{
		if (IsDebug()) Print("getRouteType", "m_nextMarker.IsManeuver()="+m_nextMarker.IsManeuver());
		if (m_nextMarker and m_nextMarker.IsManeuver()) return ZmvExtensionType.UseShunt;
        return GetDefaultUseExtensionType();
	}

	bool IsMainRoute()
	{
		return GetUseExtensionType() == ZmvExtensionType.UseWW;
	}
    //#endregion Extensions
};
//#endregion
