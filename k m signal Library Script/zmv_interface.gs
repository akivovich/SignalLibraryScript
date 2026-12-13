include "zmvSignalInterface.gs"

//#region ZmvLensesData ===================================================================================
class ZmvLensesData
{
    string/*ZmvLenseType*/[] m_lenses = new string[0];

    public string/*ZmvLenseType*/[] GetLenses() { return m_lenses; }

    bool lenseExists(string/*ZmvLenseType*/ lense)
    {
        int i, len = m_lenses.size();
        for (i = 0; i < len; i++)
        {
            if (m_lenses[i] == lense)
                return true;
        }
        return false;
    }

    public void AddLense(string/*ZmvLenseType*/ lense)
	{ 
		if (!lenseExists(lense))
			m_lenses[m_lenses.size()] = lense;
	}
};
//#endregion

class ZmvInterface
{
    public define int MAX_FREE_BLOCKS = 10;

    public void Init(Asset asset) {}
    public void Init(ZmvSignalInterface signal, Soup config) {}
    public void GetProperties(Soup db) {}
    public void SetProperties(Soup db) {}
    public string[] GetAllLenses() { return new string[0]; }
    public int  GetZmvLensesState() {return 0; }
    public bool IsProhodnoy() { return false; }
    public bool IsRepeaterLib() { return false; }
    public int  GetFreeBlocksCount() { return 0; }
    public ZmvMarker GetPathMarker() { return null; }
	public ZmvSignalInterface GetSignal() { return null; }

	public bool IsDebug() { return false; }
	public void Print(string method, string s) {}

    public void TurnOnInvitationSignal(Message msg) {}
    public void SetAutoblock(Message msg) {}
    public void SetPropagatedProperties(ZmvSignalInterface src, string par) {}
    public bool SetBlock(Train train, bool addToQueueIfBusy) {return false;}
    public void SetBlock(Message msg) {}
    public void SetUnblock(Train train) {}
    public void SetUnblock(Message msg) {}
    public void SetSemiautoMode(Message msg) {}
    public void SetAutoMode(Message msg) {}
	public void SetAutomatManually(bool auto) {}
    public void BrowserUrlHandler(Message msg) {}
	public void ObjectEnter(Message msg) {}
	public void ObjectLeave(Message msg) {}
	public void OnCTRL(Message msg) {}
	
    public string GetPropertyTitleHTML(string title) {return ""; }
    public string GetPropertyHTML(string name, string value, string valueId, string allPref)  {return ""; }
    public string GetDescriptionHTML(StringTable ST, string content)  {return ""; }
 	public string GetPropertyType(string id) {return "string"; }
 	public string GetPropertyName(string id) {return ""; }
    public string GetPropertyValue(string id)  {return ""; }
    public string GetPropertiesContent(StringTable ST) {return "";}
	public string GetViewDetails() {return "";}

	public string[] GetPropertyElementList(string id) { return new string[0]; }
    public void SetPropertyValue(string id, string val) {}
    public void SetPropertyValue(string id, int val) {}
    public void SetPropertyValue(string id, string val, int index) {}
    public void LinkPropertyValue(string id) {}
	public Soup GetNeighborProperties() { return null; }
    public void ResetSignal() {}

    public bool IsSemiautomat() { return false; }
    public bool SupportsAutoNumbering() { return false; }
    public void OnChangeFreeBlocksCount() {}
    public void UpdateSignalState() {}

    public bool UseSignalType(int type) { return false; }
    public bool IsLenseInConfig(Soup[] effects, string/*ZmvLenseType*/ lense) { return false; }
    public bool IsLenseInConfig(string/*ZmvLenseType*/ lense) { return false; }
    public void AddSignalType(int/*ZmvSignalType*/ signalType, ZmvLensesData data) {}   //register and add lenses to all lenses
    public bool IsAutoblockCurrent() { return false; }
    public bool IsAutoblockProp() { return false; }
    public void SetAutoblock(bool autoblock) {}
    public void SetAutoblockCurrent(bool autoblock) {} //just sets the current mode, doesn't update lenses
    public void SetAutoblockProp(bool autoblock) {} //Properties Editor method
    public void SetMaxFreeBlocks(int maxFromFrqs) {}
    public bool PropagateAutoblockIfNeed() { return false; }

    //Extensions API ===========================================================================
    public int  GetFreeBlocksToUse(int/*ZmvSignalType*/ state) { return -1; }  //-1: the signal doesn't use the state
    public bool IsManualLensesStateActive(int/*ZmvSignalType*/ state) { return false; }
    public string GetUseSignalPropertyHTML(string name, string nameId, bool isActive, string value, string valueId, string allPref) { return ""; }
    public void CheckCancelOnChange(bool changed) {} //Properties Editor: marks the changes as cancelled if the value was changed

    public bool IsBlocked(Train train) { return true; }
    public bool IsAutomated() { return true; }
	public bool IsShuntMode() { return false;}
    public void Init() {}
};
