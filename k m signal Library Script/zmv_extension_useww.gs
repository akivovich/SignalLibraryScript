include "zmv_extension_interface.gs"

// Double white signal WW. It is used on the Main route only (other routes use W, see ZmvExtensionUseShunt).
class ZmvExtensionUseWW isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
	int m_nUseWW = 1;	//free blocks needed
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtUseWW::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public int GetFreeBlocksToUse(int state)
	{
		if (state == ZmvSignalType.WW) return m_nUseWW;
		return -1;
	}

	public int FixMaxFreeBlocks(int max)
	{
		if (max < m_nUseWW) max = m_nUseWW;
		return max;
	}

	// Main route only
	public int GetLensesStateByFreeBlocks(int freeBlocks)
	{
		if (IsEnough(/*freeBlocksToUse=*/m_nUseWW, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.WW;
		return -1;
	}

	public int GetSignalState(int state)
	{
		if (state == ZmvSignalType.WW) return m_interface.GetSignal().YELLOW;
		return -1;
	}

	public string GetStateDisplayValue(StringTable ST, int state)
	{
		if (state != ZmvSignalType.WW) return "";
		string signalStateW = ST.GetString("signal-state-w");
		return signalStateW + " + " + signalStateW;
	}
	//#endregion API
	//#region Editor =================================================================================================
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		return GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-ww", /*nameId=*/"nameWW", /*state=*/ZmvSignalType.WW, /*count=*/m_nUseWW, /*propId=*/"useWW");
	}

	public int GetLensesStateByPropId(string id)
	{
		if (id == "nameWW") return ZmvSignalType.WW;
		return -1;
	}

	public string GetPropertyType(string id)
	{
		if (id == "useWW") return "int";
		return "";
	}

	public string GetPropertyName(StringTable ST, string id)
	{
		if (id == "useWW") return GetCountPropertyName(ST);
		return "";
	}

	public string GetPropertyValue(string id)
	{
		if (id == "useWW") return (string)m_nUseWW;
		return "";
	}

	public bool SetPropertyValue(string id, int val)
	{
		if (id != "useWW") return false;
		if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		m_nUseWW = val;
		return true;
	}

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useWW")
		{
			savedProps.SetNamedTag("n-use-ww", m_nUseWW);
			m_nUseWW = soup.GetNamedTagAsInt("n-use-ww");
		}
	}

	public void RestorePropertiesInEditor(Soup savedProps)
	{
		if (savedProps.GetIndexForNamedTag("n-use-ww") >= 0) m_nUseWW = savedProps.GetNamedTagAsInt("n-use-ww");
	}
	//#endregion Editor
	//#region Properties =============================================================================================
	public void GetProperties(Soup db)
	{
		db.SetNamedTag("n-use-ww", m_nUseWW);
	}

	public void SetProperties(Soup db)
	{
		int useWW = db.GetNamedTagAsInt("n-use-ww", m_nUseWW);
		m_interface.CheckCancelOnChange(useWW != m_nUseWW);
		m_nUseWW = useWW;
	}
	//#endregion Properties
	//#region Init ===================================================================================================
	public void InitLenses(Soup config, Soup[] effects)
	{
		bool bW  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scW);
		bool bWW = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scWW);
		if (!bW or !bWW) Exception(" doesn't contain one of bW or bWW lense");

		ZmvLensesData lenseCur = new ZmvLensesData();
		lenseCur.AddLense(ZmvLenseType.scW);
		lenseCur.AddLense(ZmvLenseType.scWW);
		m_interface.AddSignalType(/*signalType=*/ZmvSignalType.WW, /*data=*/lenseCur);
		if (m_bDebug) Print("InitLenses", "ZmvSignalType.WW");
	}
	//#endregion Init
};
