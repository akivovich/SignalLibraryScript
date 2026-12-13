include "zmv_extension_interface.gs"

// Blinking Y signal (Depot passing signal).
class ZmvExtensionUseYf isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
	int m_nUseYf = 1;	//free blocks needed
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtUseYf::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public int GetFreeBlocksToUse(int state)
	{
		if (state == ZmvSignalType.Yf) return m_nUseYf;
		return -1;
	}

	public int FixMaxFreeBlocks(int max)
	{
		if (max < m_nUseYf) max = m_nUseYf;
		return max;
	}

	public int GetLensesStateByFreeBlocks(int freeBlocks)
	{
		if (IsEnough(/*freeBlocksToUse=*/m_nUseYf, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.Yf;
		return -1;
	}

	public int GetSignalState(int state)
	{
		if (state == ZmvSignalType.Yf) return m_interface.GetSignal().YELLOW;
		return -1;
	}

	public string GetStateDisplayValue(StringTable ST, int state)
	{
		if (state != ZmvSignalType.Yf) return "";
		string y = ST.GetString("signal-state-y");
		string blink = ST.GetString("signal-state-blink");
		return y + blink;
	}
	//#endregion API
	//#region Editor =================================================================================================
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		return GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-yf", /*nameId=*/"nameYf", /*state=*/ZmvSignalType.Yf, /*count=*/m_nUseYf, /*propId=*/"useYf");
	}

	public int GetLensesStateByPropId(string id)
	{
		if (id == "nameYf") return ZmvSignalType.Yf;
		return -1;
	}

	public string GetPropertyType(string id)
	{
		if (id == "useYf") return "int";
		return "";
	}

	public string GetPropertyName(StringTable ST, string id)
	{
		if (id == "useYf") return GetCountPropertyName(ST);
		return "";
	}

	public string GetPropertyValue(string id)
	{
		if (id == "useYf") return (string)m_nUseYf;
		return "";
	}

	public bool SetPropertyValue(string id, int val)
	{
		if (id != "useYf") return false;
		if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		m_nUseYf = val;
		return true;
	}

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useYf")
		{
			savedProps.SetNamedTag("n-use-yf", m_nUseYf);
			m_nUseYf = soup.GetNamedTagAsInt("n-use-yf");
		}
	}

	public void RestorePropertiesInEditor(Soup savedProps)
	{
		if (savedProps.GetIndexForNamedTag("n-use-yf") >= 0) m_nUseYf = savedProps.GetNamedTagAsInt("n-use-yf");
	}
	//#endregion Editor
	//#region Properties =============================================================================================
	public void GetProperties(Soup db)
	{
		db.SetNamedTag("n-use-yf", m_nUseYf);
	}

	public void SetProperties(Soup db)
	{
		int useYf = db.GetNamedTagAsInt("n-use-yf", m_nUseYf);
		m_interface.CheckCancelOnChange(useYf != m_nUseYf);
		m_nUseYf = useYf;
	}
	//#endregion Properties
	//#region Init ===================================================================================================
	public void InitLenses(Soup config, Soup[] effects)
	{
		bool bYf = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYf);
		if (!bYf) Exception(" doesn't contain Yf lense");

		ZmvLensesData lenseCur = new ZmvLensesData();
		lenseCur.AddLense(ZmvLenseType.scYf);
		m_interface.AddSignalType(/*signalType=*/ZmvSignalType.Yf, /*data=*/lenseCur);
		if (m_bDebug) Print("InitLenses", "ZmvSignalType.Yf");
	}
	//#endregion Init
};
